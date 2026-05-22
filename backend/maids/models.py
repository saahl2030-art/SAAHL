from django.db import models
from users.models import User
import uuid


class Maid(models.Model):
    """Model representing a maid/domestic worker"""

    class MaidType(models.TextChoices):
        LOCAL = "LOCAL", "خادمة من داخل الدولة"
        ABROAD = "ABROAD", "خادمة من خارج الدولة"

    class ExperienceLevel(models.TextChoices):
        BEGINNER = "مبتدئة", "مبتدئة"
        INTERMEDIATE = "متوسطة", "متوسطة"
        ADVANCED = "متقدمة", "متقدمة"
        EXPERT = "خبيرة", "خبيرة"

    class Status(models.TextChoices):
        AVAILABLE = "AVAILABLE", "Available"
        BOOKED = "BOOKED", "Booked"
        CONTRACTED = "CONTRACTED", "Contracted"
        RETURNED = "RETURNED", "Returned"

    # Basic Information
    office = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="maids",
        limit_choices_to={"role": "OFFICE"},
    )
    maid_type = models.CharField(
        max_length=10,
        choices=MaidType.choices,
        default=MaidType.LOCAL,
        verbose_name="نوع العاملة",
    )
    reference_number = models.CharField(
        max_length=50, blank=True, null=True, verbose_name="الرقم التعريفي (ID)"
    )
    full_name = models.CharField(max_length=255, verbose_name="الاسم الكامل")
    nationality = models.CharField(max_length=100, verbose_name="الجنسية")
    age = models.PositiveIntegerField(verbose_name="العمر")
    religion = models.CharField(
        max_length=50, blank=True, null=True, verbose_name="الديانة"
    )
    experience_level = models.CharField(
        max_length=50,
        choices=ExperienceLevel.choices,
        default=ExperienceLevel.BEGINNER,
        verbose_name="المستوى المهني",
    )

    # Identity Document
    identity_document = models.FileField(
        upload_to="maids/identity_documents/",
        blank=True,
        null=True,
        verbose_name="وثيقة الهوية",
    )
    cv_file = models.FileField(
        upload_to="maids/cvs/",
        blank=True,
        null=True,
        verbose_name="السيرة الذاتية (CV)",
    )

    # Professional Information
    supervisor_name = models.CharField(
        max_length=100, verbose_name="اسم الموظف المسؤول"
    )
    supervisor_phone = models.CharField(max_length=20, verbose_name="رقم هاتف المشرف")

    # External experience details - now handled by MaidExperience model
    # Keeping these for backward compatibility during migration
    experience_country = models.CharField(
        max_length=100,
        blank=True,
        null=True,
        verbose_name="الدولة التي تم اكتساب الخبرة فيها (قديم)",
    )
    experience_years = models.PositiveIntegerField(
        blank=True, null=True, verbose_name="عدد سنوات الخبرة (قديم)"
    )

    # Skills - stored as JSON array
    skills = models.JSONField(default=list, blank=True, verbose_name="المهارات")

    # Pricing Information
    monthly_salary = models.DecimalField(
        max_digits=10, decimal_places=2, verbose_name="الراتب الشهري"
    )
    office_fee = models.DecimalField(
        max_digits=10, decimal_places=2, verbose_name="اجمالي رسوم استقدام العاملة"
    )
    trial_period_days = models.PositiveIntegerField(
        default=30, verbose_name="فترة التجربة (أيام)"
    )
    trial_period_fee = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        verbose_name="رسوم فترة التجربة",
    )
    guarantee_amount = models.DecimalField(
        max_digits=10, decimal_places=2, verbose_name="الدفعة المقدمة"
    )
    vat_rate = models.DecimalField(
        max_digits=5,
        decimal_places=2,
        default=0,
        verbose_name="نسبة الضريبة %",
    )

    # Abroad maid specific - Visa price
    visa_price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        blank=True,
        null=True,
        verbose_name="سعر التأشيرة",
        help_text="يُستخدم فقط للخادمات من خارج الدولة",
    )

    # Delivery Information
    delivery_fee_same_area = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        verbose_name="رسوم التوصيل - نفس المنطقة",
    )
    delivery_fee_different_area = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0,
        verbose_name="رسوم التوصيل - خارج المنطقة",
    )
    delivery_duration = models.PositiveIntegerField(
        default=3,
        verbose_name="مدة التوصيل المتوقعة (أيام)",
    )
    # Abroad maid specific - Average arrival days

    # Status
    status = models.CharField(
        max_length=50,
        choices=Status.choices,
        default=Status.AVAILABLE,
        verbose_name="الحالة",
    )

    # Media
    # Photos will be handled separately in MaidPhoto model
    video = models.FileField(
        upload_to="maids/videos/", blank=True, null=True, verbose_name="فيديو تعريفي"
    )

    # Metadata
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        # verbose_name = "عاملة"
        # verbose_name_plural = "عاملات"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.full_name}"


class MaidPhoto(models.Model):
    """Model for storing multiple photos for a maid"""

    maid = models.ForeignKey(Maid, on_delete=models.CASCADE, related_name="photos")
    photo = models.ImageField(upload_to="maids/photos/", verbose_name="صورة")
    order = models.PositiveIntegerField(default=0, verbose_name="الترتيب")
    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        # verbose_name = "صورة العاملة"
        # verbose_name_plural = "صور العاملات"
        ordering = ["order", "uploaded_at"]

    def __str__(self):
        return f"Photo {self.order} for {self.maid.full_name}"


class MaidExperience(models.Model):
    """Model for storing multiple work experience entries for a maid"""

    maid = models.ForeignKey(Maid, on_delete=models.CASCADE, related_name="experiences")
    country = models.CharField(max_length=100, verbose_name="الدولة")
    years = models.PositiveIntegerField(verbose_name="عدد السنوات")
    order = models.PositiveIntegerField(default=0, verbose_name="الترتيب")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        # verbose_name = "خبرة العاملة"
        # verbose_name_plural = "خبرات العاملات"
        ordering = ["order", "created_at"]

    def __str__(self):
        return f"{self.country} - {self.years} سنوات ({self.maid.full_name})"


class MaidFavorite(models.Model):
    """Model for storing favorite maids for users (sponsors)"""

    user = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name="favorite_maids"
    )
    maid = models.ForeignKey(
        Maid, on_delete=models.CASCADE, related_name="favorited_by"
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        # verbose_name = "عاملة مفضلة"
        # verbose_name_plural = "عاملات مفضلات"
        unique_together = ["user", "maid"]

    def __str__(self):
        return f"{self.user.username} likes {self.maid.full_name}"
