from rest_framework import serializers
from .models import StripeAccount, Payment, RefundRequest, Contract
from decimal import Decimal


class StripeAccountSerializer(serializers.ModelSerializer):
    """Serializer for Stripe Connect accounts."""

    is_fully_onboarded = serializers.BooleanField(read_only=True)
    username = serializers.CharField(source="user.username", read_only=True)

    class Meta:
        model = StripeAccount
        fields = [
            "id",
            "stripe_account_id",
            "onboarding_status",
            "charges_enabled",
            "payouts_enabled",
            "details_submitted",
            "is_fully_onboarded",
            "username",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "stripe_account_id",
            "charges_enabled",
            "payouts_enabled",
            "details_submitted",
        ]


class PaymentSerializer(serializers.ModelSerializer):
    """Serializer for payment records."""

    sponsor_name = serializers.SerializerMethodField()
    office_name = serializers.SerializerMethodField()
    net_amount = serializers.DecimalField(
        max_digits=10, decimal_places=2, read_only=True
    )
    status_display = serializers.CharField(source="get_status_display", read_only=True)
    payment_type_display = serializers.CharField(
        source="get_payment_type_display", read_only=True
    )

    class Meta:
        model = Payment
        fields = [
            "id",
            "booking",
            "sponsor",
            "sponsor_name",
            "office",
            "office_name",
            "payment_type",
            "payment_type_display",
            "status",
            "status_display",
            "stripe_payment_intent_id",
            "transfer_group",
            "amount",
            "platform_fee",
            "office_amount",
            "delivery_fee",
            "visa_processing_fee",
            "vat_amount",
            "vat_rate",
            "refunded_amount",
            "refund_reason",
            "net_amount",
            "receipt_url",
            "failure_message",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "stripe_payment_intent_id",
            "stripe_charge_id",
            "stripe_refund_id",
            "receipt_url",
        ]

    def get_sponsor_name(self, obj):
        if hasattr(obj.sponsor, "sponsor_profile") and obj.sponsor.sponsor_profile:
            return obj.sponsor.sponsor_profile.full_name or obj.sponsor.username
        return obj.sponsor.username

    def get_office_name(self, obj):
        if hasattr(obj.office, "office_profile") and obj.office.office_profile:
            return obj.office.office_profile.office_name or obj.office.username
        return obj.office.username


class PaymentSummarySerializer(serializers.Serializer):
    """
    Serializer for payment summary before checkout.
    Used to display financial breakdown to sponsor.
    """

    # Previous payments
    deposit_paid = serializers.DecimalField(max_digits=10, decimal_places=2)
    deposit_total_paid = serializers.DecimalField(
        max_digits=10, decimal_places=2, required=False, default=Decimal("0")
    )
    platform_fee_paid = serializers.DecimalField(
        max_digits=10, decimal_places=2, required=False, default=Decimal("0")
    )
    deposit_payment_id = serializers.IntegerField(allow_null=True)

    # Current payment breakdown
    maid_cost = serializers.DecimalField(max_digits=10, decimal_places=2)
    office_fee = serializers.DecimalField(max_digits=10, decimal_places=2)
    trial_period_fee = serializers.DecimalField(max_digits=10, decimal_places=2)
    guarantee_amount = serializers.DecimalField(max_digits=10, decimal_places=2)

    # Optional fees
    delivery_fee = serializers.DecimalField(max_digits=10, decimal_places=2)
    visa_processing_fee = serializers.DecimalField(max_digits=10, decimal_places=2)
    visa_price = serializers.DecimalField(
        max_digits=10, decimal_places=2
    )  # For ABROAD maids

    # VAT
    subtotal = serializers.DecimalField(max_digits=10, decimal_places=2)
    vat_rate = serializers.DecimalField(max_digits=5, decimal_places=2)
    vat_amount = serializers.DecimalField(max_digits=10, decimal_places=2)

    # Final amounts
    total_amount = serializers.DecimalField(max_digits=10, decimal_places=2)
    remaining_amount = serializers.DecimalField(max_digits=10, decimal_places=2)


class CreateTrialDepositSerializer(serializers.Serializer):
    """Serializer for creating trial deposit payment."""

    booking_id = serializers.IntegerField()

    def validate_booking_id(self, value):
        from bookings.models import Booking

        try:
            booking = Booking.objects.get(id=value)
            if booking.status != Booking.Status.RESERVED:
                raise serializers.ValidationError("الحجز ليس في حالة 'محجوز' للدفع")
            return value
        except Booking.DoesNotExist:
            raise serializers.ValidationError("الحجز غير موجود")


class CreateCompletionPaymentSerializer(serializers.Serializer):
    """Serializer for creating completion payment."""

    booking_id = serializers.IntegerField()
    include_delivery = serializers.BooleanField(default=False)
    delivery_address = serializers.JSONField(required=False, allow_null=True)
    include_visa_processing = serializers.BooleanField(default=False)
    accept_terms = serializers.BooleanField()

    def validate(self, data):
        if not data.get("accept_terms"):
            raise serializers.ValidationError(
                {"accept_terms": "يجب الموافقة على الشروط والأحكام"}
            )

        if data.get("include_delivery") and not data.get("delivery_address"):
            raise serializers.ValidationError(
                {"delivery_address": "يرجى إدخال عنوان التوصيل"}
            )

        return data


class RefundRequestSerializer(serializers.ModelSerializer):
    """Serializer for refund requests."""

    status_display = serializers.CharField(source="get_status_display", read_only=True)
    refund_type_display = serializers.CharField(
        source="get_refund_type_display", read_only=True
    )

    class Meta:
        model = RefundRequest
        fields = [
            "id",
            "payment",
            "booking",
            "refund_type",
            "refund_type_display",
            "status",
            "status_display",
            "refund_method",
            "original_amount",
            "trial_days_used",
            "daily_trial_fee",
            "trial_deduction",
            "refund_amount",
            "reason",
            "processing_days",
            "processed_at",
            "created_at",
        ]
        read_only_fields = [
            "trial_deduction",
            "refund_amount",
            "processed_at",
        ]


class CreateRefundRequestSerializer(serializers.Serializer):
    """Serializer for creating a refund request."""

    booking_id = serializers.IntegerField()
    refund_type = serializers.ChoiceField(choices=RefundRequest.RefundType.choices)
    reason = serializers.CharField()
    refund_method = serializers.ChoiceField(
        choices=RefundRequest.RefundMethod.choices,
        default=RefundRequest.RefundMethod.STRIPE_REFUND,
    )
    # Bank details for bank transfer
    bank_account_name = serializers.CharField(required=False, allow_blank=True)
    bank_account_number = serializers.CharField(required=False, allow_blank=True)
    bank_name = serializers.CharField(required=False, allow_blank=True)

    def validate(self, data):
        if data["refund_method"] == RefundRequest.RefundMethod.BANK_TRANSFER:
            if not all(
                [
                    data.get("bank_account_name"),
                    data.get("bank_account_number"),
                    data.get("bank_name"),
                ]
            ):
                raise serializers.ValidationError(
                    "يرجى إدخال جميع بيانات الحساب البنكي للتحويل"
                )
        return data


class ContractSerializer(serializers.ModelSerializer):
    """Serializer for contracts."""

    class Meta:
        model = Contract
        fields = [
            "id",
            "booking",
            "payment",
            "contract_number",
            "pdf_file",
            "sponsor_signature_name",
            "office_signature_name",
            "sponsor_accepted_at",
            "office_accepted_at",
            "created_at",
        ]
        read_only_fields = ["contract_number", "pdf_file"]


class OfficeOnboardingSerializer(serializers.Serializer):
    """Serializer for initiating office Stripe onboarding."""

    return_url = serializers.URLField(required=False)
    refresh_url = serializers.URLField(required=False)
