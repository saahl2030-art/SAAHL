from django.db import models
from django.conf import settings
import uuid
from maids.models import Maid


class Booking(models.Model):

    class Status(models.TextChoices):
        RESERVED = "RESERVED", "Reserved (3 Hours)"
        CONFIRMED_TRIAL = "CONFIRMED_TRIAL", "Confirmed (Under Trial)"
        PROCESSED_FOR_VISA = "PROCESSED_FOR_VISA", "Processed for Visa"
        COMPLETED = "COMPLETED", "Completed"
        CANCELLED = "CANCELLED", "Cancelled"
        RETURNED = "RETURNED", "Returned"
        REPLACED = "REPLACED", "Replaced"
        EXPIRED = "EXPIRED", "Expired"

    class DeliveryMethod(models.TextChoices):
        PICKUP = "PICKUP", "Pickup from Office"
        DELIVERY = "DELIVERY", "Delivery"

    sponsor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="bookings",
        limit_choices_to={"role": "SPONSOR"},
    )
    maid = models.ForeignKey(Maid, on_delete=models.CASCADE, related_name="bookings")
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.RESERVED
    )

    # Dates
    booking_date = models.DateTimeField(auto_now_add=True)
    reservation_expiry = models.DateTimeField(null=True, blank=True)

    # Trial
    trial_start_date = models.DateField(null=True, blank=True)
    trial_end_date = models.DateField(null=True, blank=True)

    # Delivery
    delivery_method = models.CharField(
        max_length=20, choices=DeliveryMethod.choices, null=True, blank=True
    )
    delivery_address = models.JSONField(null=True, blank=True)  # Store address details
    delivery_fee = models.DecimalField(max_digits=10, decimal_places=2, default=0)

    # Financials
    initial_payment_amount = models.DecimalField(
        max_digits=10, decimal_places=2, default=0
    )
    final_payment_amount = models.DecimalField(
        max_digits=10, decimal_places=2, default=0
    )
    total_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)

    # Meta
    notes = models.TextField(blank=True)
    visa_processing_requested = models.BooleanField(default=False)
    refund_amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    is_extended = models.BooleanField(default=False)
    hidden_for_sponsor = models.BooleanField(default=False)
    hidden_for_office = models.BooleanField(default=False)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Booking"
        verbose_name_plural = "Bookings"

    def __str__(self):
        return f"{self.sponsor.username} - {self.maid.full_name} ({self.status})"


class Review(models.Model):
    """Review model for sponsors to rate offices after completing a booking"""

    booking = models.OneToOneField(
        Booking,
        on_delete=models.CASCADE,
        related_name="review",
    )
    sponsor = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="submitted_reviews",
        limit_choices_to={"role": "SPONSOR"},
    )
    office = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="received_reviews",
        limit_choices_to={"role": "OFFICE"},
    )
    rating = models.PositiveSmallIntegerField(
        choices=[(i, str(i)) for i in range(1, 6)],  # 1-5 stars
        help_text="Rating from 1 to 5 stars",
    )
    comment = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Review"
        verbose_name_plural = "Reviews"
        # Ensure one review per booking
        unique_together = ["booking", "sponsor"]

    def __str__(self):
        return f"Review by {self.sponsor.username} for {self.office.username} - {self.rating} stars"
