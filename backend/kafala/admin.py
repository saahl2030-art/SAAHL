from django.contrib import admin
from .models import KafalaPost, KafalaPostPayment


@admin.register(KafalaPost)
class KafalaPostAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "gender",
        "experience_type",
        "age",
        "listing_duration_days",
        "start_date",
        "expiry_date",
        "is_active",
        "sponsor",
        "created_at",
    )
    list_filter = (
        "gender",
        "experience_type",
        "is_active",
        "start_date",
        "expiry_date",
    )
    search_fields = (
        "name",
        "experience_type",
        "contact_number",
        "sponsor__username",
        "sponsor__email",
    )
    readonly_fields = ("expiry_date", "created_at")

    fieldsets = (
        (
            "المعلومات الأساسية (Basic Info)",
            {
                "fields": (
                    "name",
                    "age",
                    "gender",
                    "experience_type",
                    "skills",
                    "sponsor",
                )
            },
        ),
        ("الوسائط (Media)", {"fields": ("profile_picture",)}),
        (
            "تفاصيل العرض (Listing Details)",
            {
                "fields": (
                    "reasons_for_transfer",
                    "listing_duration_days",
                    "start_date",
                    "expiry_date",
                    "contact_number",
                    "is_active",
                )
            },
        ),
        ("التواريخ (Dates)", {"fields": ("created_at",)}),
    )

    def get_queryset(self, request):
        return super().get_queryset(request).select_related("sponsor")


@admin.register(KafalaPostPayment)
class KafalaPostPaymentAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "post",
        "sponsor",
        "amount",
        "status",
        "created_at",
    )
    list_filter = ("status", "created_at")
    search_fields = (
        "post__name",
        "sponsor__username",
        "sponsor__email",
        "stripe_checkout_session_id",
        "stripe_payment_intent_id",
    )
    readonly_fields = (
        "created_at",
        "updated_at",
        "stripe_checkout_session_id",
        "stripe_payment_intent_id",
        "stripe_charge_id",
        "receipt_url",
    )
    list_select_related = ("post", "sponsor")
