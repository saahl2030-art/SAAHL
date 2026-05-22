from django.db import models
from users.models import User
import uuid


class KafalaPost(models.Model):

    class Gender(models.TextChoices):
        MALE = "ذكر", "ذكر"
        FEMALE = "أنثى", "أنثى"

    sponsor = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="kafala_posts",
        null=True,
        blank=True,
    )

    # Anonymous Edit Token - allows anyone with this token to edit the post
    edit_token = models.UUIDField(
        default=uuid.uuid4,
        editable=False,
        # unique=True,
        null=True,
        blank=True,
        verbose_name="رمز التعديل",
    )

    # Worker Details
    name = models.CharField(max_length=255, verbose_name="الاسم")
    age = models.PositiveIntegerField(verbose_name="العمر")
    gender = models.CharField(
        max_length=10, choices=Gender.choices, verbose_name="الجنس"
    )

    class CurrentStatus(models.TextChoices):
        ON_SPONSORSHIP = "على كفالتي", "على كفالتي"
        STOPPED_WORKING = "موقوفة عن العمل", "موقوفة عن العمل"
        CONTRACT_EXPIRED = "منتهية عقد", "منتهية عقد"
        READY_FOR_TRANSFER = "جاهزة لنقل الكفالة", "جاهزة لنقل الكفالة"

    nationality = models.CharField(
        max_length=100, verbose_name="الجنسية", blank=True, null=True
    )
    current_status = models.CharField(
        max_length=100,
        choices=CurrentStatus.choices,
        verbose_name="حالة العامل الحالية",
        blank=True,
        null=True,
    )
    experience_type = models.CharField(max_length=100, verbose_name="مجال العمل")
    skills = models.JSONField(default=list, verbose_name="المهارات")

    # Media
    profile_picture = models.ImageField(
        upload_to="kafala/photos/", blank=True, null=True, verbose_name="الصورة الشخصية"
    )

    # Transfer Details
    reasons_for_transfer = models.TextField(verbose_name="أسباب التنازل")
    listing_duration_days = models.PositiveIntegerField(verbose_name="مدة العرض (أيام)")
    start_date = models.DateField(verbose_name="تاريخ بدء العرض")
    contact_number = models.CharField(max_length=20, verbose_name="رقم التواصل")

    # Status
    created_at = models.DateTimeField(auto_now_add=True)
    is_active = models.BooleanField(default=True, verbose_name="نشط")
    expiry_date = models.DateField(blank=True, null=True, verbose_name="تاريخ الانتهاء")

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "طلب تنازل"
        verbose_name_plural = "طلبات التنازل"

    def save(self, *args, **kwargs):
        from datetime import timedelta

        if self.start_date and self.listing_duration_days:
            self.expiry_date = self.start_date + timedelta(
                days=self.listing_duration_days
            )
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.name} ({self.experience_type})"


class KafalaPostPayment(models.Model):
    """
    Payment record for Kafala Transfer listing packages (platform fee).
    A post becomes active only after payment is confirmed via Stripe webhook.
    """

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        PROCESSING = "PROCESSING", "Processing"
        SUCCEEDED = "SUCCEEDED", "Succeeded"
        FAILED = "FAILED", "Failed"
        CANCELLED = "CANCELLED", "Cancelled"

    sponsor = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="kafala_payments",
        null=True,
        blank=True,
    )
    post = models.ForeignKey(
        KafalaPost,
        on_delete=models.CASCADE,
        related_name="payments",
    )

    amount = models.DecimalField(max_digits=10, decimal_places=2)
    status = models.CharField(
        max_length=20, choices=Status.choices, default=Status.PENDING
    )

    stripe_checkout_session_id = models.CharField(max_length=255, blank=True, null=True)
    stripe_payment_intent_id = models.CharField(max_length=255, blank=True, null=True)
    stripe_charge_id = models.CharField(max_length=255, blank=True, null=True)
    receipt_url = models.URLField(blank=True, null=True)
    failure_message = models.TextField(blank=True)
    metadata = models.JSONField(default=dict, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]
        verbose_name = "Kafala Post Payment"
        verbose_name_plural = "Kafala Post Payments"

    def __str__(self):
        return f"KafalaPayment {self.id} - {self.amount} AED - {self.status}"
