from django.db import models
from django.conf import settings
from bookings.models import Booking
from decimal import Decimal
import uuid


class StripeAccount(models.Model):
    """
    Stripe Connect Express Account for Offices.
    Offices must complete onboarding before they can receive payments.
    """

    class OnboardingStatus(models.TextChoices):
        PENDING = "PENDING", "Pending"
        IN_PROGRESS = "IN_PROGRESS", "In Progress"
        COMPLETED = "COMPLETED", "Completed"
        RESTRICTED = "RESTRICTED", "Restricted"

    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="stripe_account",
        limit_choices_to={"role": "OFFICE"},
    )
    stripe_account_id = models.CharField(max_length=255, unique=True)
    onboarding_status = models.CharField(
        max_length=20,
        choices=OnboardingStatus.choices,
        default=OnboardingStatus.PENDING,
    )
    charges_enabled = models.BooleanField(default=False)
    payouts_enabled = models.BooleanField(default=False)
    details_submitted = models.BooleanField(default=False)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name = "Stripe Account"
        verbose_name_plural = "Stripe Accounts"

    def __str__(self):
        return f"Stripe Account for {self.user.username}"

    @property
    def is_fully_onboarded(self):
        """Check if the office can receive payments."""
        # For UAE Recipient accounts, charges_enabled may be False
        # as the platform handles the charges.
        return (
            self.onboarding_status == self.OnboardingStatus.COMPLETED
            and self.payouts_enabled
        )


class Payment(models.Model):
    """
    Payment record for booking transactions.
    Supports trial deposits, completion payments, and refunds.
    """

    class PaymentType(models.TextChoices):
        TRIAL_DEPOSIT = "TRIAL_DEPOSIT", "Trial Deposit (Guarantee)"
        COMPLETION = "COMPLETION", "Completion Payment"
        ADDITIONAL_SERVICES = "ADDITIONAL_SERVICES", "Additional Services"

    class PaymentStatus(models.TextChoices):
        PENDING = "PENDING", "Pending Payment"
        PROCESSING = "PROCESSING", "Processing"
        SUCCEEDED = "SUCCEEDED", "Payment Succeeded"
        FAILED = "FAILED", "Payment Failed"
        PARTIALLY_REFUNDED = "PARTIALLY_REFUNDED", "Partially Refunded"
        FULLY_REFUNDED = "FULLY_REFUNDED", "Fully Refunded"
        CANCELLED = "CANCELLED", "Cancelled"

    # References
    booking = models.ForeignKey(
        Booking,
        on_delete=models.CASCADE,
        related_name="payments",
    )
    sponsor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="sponsor_payments",
        limit_choices_to={"role": "SPONSOR"},
    )
    office = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="office_payments",
        limit_choices_to={"role": "OFFICE"},
    )

    # Payment Type and Status
    payment_type = models.CharField(
        max_length=30,
        choices=PaymentType.choices,
    )
    status = models.CharField(
        max_length=30,
        choices=PaymentStatus.choices,
        default=PaymentStatus.PENDING,
    )

    # Stripe References
    stripe_payment_intent_id = models.CharField(max_length=255, blank=True, null=True)
    stripe_charge_id = models.CharField(max_length=255, blank=True, null=True)
    transfer_group = models.CharField(
        max_length=255,
        blank=True,
        null=True,
        help_text="Links related payments together (deposit + completion)",
    )

    # Financial Details (in AED - fils precision)
    amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        help_text="Total amount charged",
    )
    platform_fee = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal("0.00"),
        help_text="Platform fee deducted",
    )
    office_amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal("0.00"),
        help_text="Amount transferred to office",
    )

    # Optional fees breakdown
    delivery_fee = models.DecimalField(
        max_digits=10, decimal_places=2, default=Decimal("0.00")
    )
    visa_processing_fee = models.DecimalField(
        max_digits=10, decimal_places=2, default=Decimal("0.00")
    )
    vat_amount = models.DecimalField(
        max_digits=10, decimal_places=2, default=Decimal("0.00")
    )
    vat_rate = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=Decimal("5.00"),
        help_text="VAT percentage",
    )

    # Refund tracking
    refunded_amount = models.DecimalField(
        max_digits=10, decimal_places=2, default=Decimal("0.00")
    )
    refund_reason = models.TextField(blank=True)
    stripe_refund_id = models.CharField(max_length=255, blank=True, null=True)

    # Metadata
    receipt_url = models.URLField(blank=True, null=True)
    failure_message = models.TextField(blank=True)
    metadata = models.JSONField(default=dict, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Payment"
        verbose_name_plural = "Payments"

    def __str__(self):
        return f"Payment {self.id} - {self.payment_type} - {self.amount} AED"

    @property
    def net_amount(self):
        """Amount after refunds."""
        return self.amount - self.refunded_amount


class RefundRequest(models.Model):
    """
    Refund request for return/cancellation scenarios.
    Handles trial period deductions.
    """

    class RefundType(models.TextChoices):
        FULL_RETURN = "FULL_RETURN", "Final Return"
        RETURN_WITH_REPLACEMENT = "RETURN_WITH_REPLACEMENT", "Return with Replacement"
        PARTIAL_REFUND = "PARTIAL_REFUND", "Partial Refund"

    class RefundStatus(models.TextChoices):
        PENDING = "PENDING", "Pending Approval"
        APPROVED = "APPROVED", "Approved"
        PROCESSING = "PROCESSING", "Processing"
        COMPLETED = "COMPLETED", "Completed"
        REJECTED = "REJECTED", "Rejected"

    class RefundMethod(models.TextChoices):
        BANK_TRANSFER = "BANK_TRANSFER", "Bank Transfer"
        OFFICE_PICKUP = "OFFICE_PICKUP", "Pickup from Office"
        STRIPE_REFUND = "STRIPE_REFUND", "Stripe Automatic Refund"

    payment = models.ForeignKey(
        Payment,
        on_delete=models.CASCADE,
        related_name="refund_requests",
    )
    booking = models.ForeignKey(
        Booking,
        on_delete=models.CASCADE,
        related_name="refund_requests",
    )

    refund_type = models.CharField(
        max_length=30,
        choices=RefundType.choices,
    )
    status = models.CharField(
        max_length=20,
        choices=RefundStatus.choices,
        default=RefundStatus.PENDING,
    )
    refund_method = models.CharField(
        max_length=20,
        choices=RefundMethod.choices,
        default=RefundMethod.STRIPE_REFUND,
    )

    # Financial Details
    original_amount = models.DecimalField(max_digits=10, decimal_places=2)
    trial_days_used = models.PositiveIntegerField(default=0)
    daily_trial_fee = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal("50.00"),
    )
    trial_deduction = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=Decimal("0.00"),
    )
    refund_amount = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        help_text="Final refund amount after deductions",
    )

    # Reason and documentation
    reason = models.TextField(help_text="Reason for return/refund")
    admin_notes = models.TextField(blank=True)

    # Processing info
    processing_days = models.PositiveIntegerField(
        default=5,
        help_text="Expected processing time in business days",
    )
    processed_at = models.DateTimeField(null=True, blank=True)

    # Bank details for bank transfer refunds
    bank_account_name = models.CharField(max_length=255, blank=True)
    bank_account_number = models.CharField(max_length=50, blank=True)
    bank_name = models.CharField(max_length=100, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Refund Request"
        verbose_name_plural = "Refund Requests"

    def __str__(self):
        return f"Refund #{self.id} - {self.refund_amount} AED"

    def calculate_refund(self):
        """Calculate refund amount after trial deductions and non-refundable platform fee."""
        # Trial days deduction
        days_deduction = self.daily_trial_fee * self.trial_days_used

        # Platform fee is non-refundable
        platform_fee_deduction = self.payment.platform_fee

        self.trial_deduction = days_deduction  # Store trial deduction

        # Total deduction includes platform fee
        total_deduction = days_deduction + platform_fee_deduction

        self.refund_amount = max(
            Decimal("0.00"),
            self.original_amount - total_deduction,
        )
        return self.refund_amount


class Contract(models.Model):
    """
    Electronic contract generated after successful payment.
    Stores PDF document and electronic signature.
    """

    booking = models.OneToOneField(
        Booking,
        on_delete=models.CASCADE,
        related_name="contract",
    )
    payment = models.ForeignKey(
        Payment,
        on_delete=models.CASCADE,
        related_name="contracts",
    )

    # Contract Details
    contract_number = models.CharField(max_length=50, unique=True)
    pdf_file = models.FileField(upload_to="contracts/", blank=True, null=True)

    # Electronic Signature
    sponsor_signature_name = models.CharField(
        max_length=255,
        help_text="Sponsor's name as electronic signature",
    )
    office_signature_name = models.CharField(
        max_length=255,
        blank=True,
        help_text="Office representative name",
    )

    # Contract terms (snapshot at time of signing)
    contract_terms = models.TextField(blank=True)
    return_policy = models.TextField(blank=True)
    platform_terms = models.TextField(blank=True)

    # Acceptance
    sponsor_accepted_at = models.DateTimeField()
    office_accepted_at = models.DateTimeField(null=True, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)

    def save(self, *args, **kwargs):
        if not self.contract_number:
            import uuid

            self.contract_number = f"SAHIL-{uuid.uuid4().hex[:8].upper()}"
        super().save(*args, **kwargs)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Contract"
        verbose_name_plural = "Contracts"

    def __str__(self):
        return f"Contract {self.contract_number}"
