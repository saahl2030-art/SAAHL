from django.contrib.auth.models import AbstractUser
from django.db import models
import uuid


class User(AbstractUser):

    class Role(models.TextChoices):
        ADMIN = "ADMIN", "Admin"
        OFFICE = "OFFICE", "Recruitment Office"
        SPONSOR = "SPONSOR", "Sponsor"

    role = models.CharField(max_length=50, choices=Role.choices, default=Role.SPONSOR)
    preferred_language = models.CharField(
        max_length=5,
        choices=[("en", "English"), ("ar", "Arabic"), ("ur", "Urdu")],
        default="ar",
    )

    verification_code = models.CharField(max_length=6, blank=True, null=True)
    verification_code_created_at = models.DateTimeField(blank=True, null=True)

    def __str__(self):
        return self.username


class OfficeProfile(models.Model):
    user = models.OneToOneField(
        User, on_delete=models.CASCADE, related_name="office_profile"
    )

    # Basic Information
    office_name = models.CharField(max_length=255, blank=True)
    license_doc = models.FileField(upload_to="licenses/", blank=True, null=True)
    license_number = models.CharField(max_length=50, blank=True)
    subscription_plan = models.CharField(max_length=50, default="BASIC")
    logo = models.ImageField(upload_to="office_logos/", blank=True, null=True)

    # Contact Info
    landline_number = models.CharField(max_length=20, blank=True)
    mobile_number = models.CharField(max_length=20, blank=True)

    # About Section
    office_features = models.TextField(blank=True, help_text="Office Features")
    why_us = models.TextField(blank=True, help_text="Why Us?")
    what_distinguishes_us = models.TextField(
        blank=True, help_text="What Distinguishes Us?"
    )
    customer_commitment = models.TextField(
        blank=True, help_text="Commitment to Customers"
    )
    performance_standards = models.TextField(
        blank=True, help_text="Performance Standards"
    )

    # Location
    emirate = models.CharField(max_length=100, blank=True)
    area = models.CharField(max_length=100, blank=True)
    street = models.CharField(max_length=255, blank=True)
    google_map_link = models.URLField(
        max_length=500, blank=True, verbose_name="رابط جوجل ماب"
    )

    # Policies & Terms
    contract_terms = models.FileField(
        upload_to="contract_terms/",
        blank=True,
        null=True,
        help_text="Contract terms with domestic helpers",
    )
    replacement_policy = models.FileField(
        upload_to="replacement_policies/",
        blank=True,
        null=True,
        help_text="Replacement and return policy",
    )
    policy_text = models.TextField(blank=True)  # Legacy field, kept for compatibility

    # Banking
    bank_account_number = models.CharField(max_length=50, blank=True)
    bank_name = models.CharField(max_length=100, blank=True)

    # Communication
    whatsapp_number = models.CharField(
        max_length=20,
        blank=True,
        help_text="WhatsApp number with country code, e.g., +971501234567",
    )

    # Subscription fields
    class SubscriptionStatus(models.TextChoices):
        ACTIVE = "ACTIVE", "Active"
        EXPIRED = "EXPIRED", "Expired"
        CANCELLED = "CANCELLED", "Cancelled"
        TRIAL = "TRIAL", "Trial"

    subscription_status = models.CharField(
        max_length=20,
        choices=SubscriptionStatus.choices,
        default=SubscriptionStatus.TRIAL,
    )
    subscription_end_date = models.DateTimeField(null=True, blank=True)
    trial_end_date = models.DateTimeField(null=True, blank=True)
    stripe_subscription_id = models.CharField(max_length=255, blank=True, null=True)
    stripe_customer_id = models.CharField(max_length=255, blank=True, null=True)

    # Free trial duration in days
    TRIAL_DAYS = 10

    is_verified = models.BooleanField(default=False)

    @property
    def whatsapp_link(self):
        """Auto-generate WhatsApp link from phone number"""
        if self.whatsapp_number:
            # Remove any non-digit characters except +
            cleaned_number = "".join(
                c for c in self.whatsapp_number if c.isdigit() or c == "+"
            )
            # Remove + for the link (WhatsApp API expects number without +)
            number_for_link = cleaned_number.replace("+", "")
            return f"https://wa.me/{number_for_link}"
        return ""

    @property
    def has_active_subscription(self):
        return True
        """Check if office has an active subscription or valid trial."""
        from django.utils import timezone

        now = timezone.now()

        if self.subscription_status == self.SubscriptionStatus.ACTIVE:
            if self.subscription_end_date and self.subscription_end_date > now:
                return True
            return False
        elif self.subscription_status == self.SubscriptionStatus.TRIAL:
            # Check if trial is still valid
            if self.trial_end_date and self.trial_end_date > now:
                return True
            return False
        return False

    @property
    def trial_days_remaining(self):
        """Get remaining trial days."""
        from django.utils import timezone

        if self.subscription_status != self.SubscriptionStatus.TRIAL:
            return 0
        if not self.trial_end_date:
            return 0

        now = timezone.now()
        if self.trial_end_date <= now:
            return 0

        remaining = (self.trial_end_date - now).days
        return max(0, remaining)

    @property
    def subscription_days_remaining(self):
        """Get remaining subscription days."""
        from django.utils import timezone

        if self.subscription_status != self.SubscriptionStatus.ACTIVE:
            return 0
        if not self.subscription_end_date:
            return 0

        now = timezone.now()
        if self.subscription_end_date <= now:
            return 0

        remaining = (self.subscription_end_date - now).days
        return max(0, remaining)

    def save(self, *args, **kwargs):
        """Override save to auto-set trial_end_date for new offices."""
        from django.utils import timezone
        from datetime import timedelta

        # If this is a new object and trial, set trial_end_date
        if not self.pk and self.subscription_status == self.SubscriptionStatus.TRIAL:
            if not self.trial_end_date:
                self.trial_end_date = timezone.now() + timedelta(days=self.TRIAL_DAYS)

        super().save(*args, **kwargs)

    def __str__(self):
        return f"Office: {self.user.username}"


class SponsorProfile(models.Model):
    user = models.OneToOneField(
        User, on_delete=models.CASCADE, related_name="sponsor_profile"
    )
    full_name = models.CharField(max_length=255, blank=True)
    emirate = models.CharField(max_length=100)
    address = models.TextField()
    iban = models.CharField(max_length=34, blank=True)
    phone_number = models.CharField(max_length=20, blank=True)
    nationality = models.CharField(max_length=50, blank=True)
    profile_picture = models.ImageField(
        upload_to="sponsor_profiles/", blank=True, null=True
    )

    emirates_id = models.CharField(max_length=50, blank=True)
    bank_name = models.CharField(max_length=100, blank=True)
    account_holder_name = models.CharField(max_length=255, blank=True)
    notifications_enabled = models.BooleanField(default=True)

    def __str__(self):
        return f"Sponsor: {self.user.username}"
