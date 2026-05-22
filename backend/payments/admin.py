from django.contrib import admin
from .models import StripeAccount, Payment, RefundRequest, Contract


@admin.register(StripeAccount)
class StripeAccountAdmin(admin.ModelAdmin):
    list_display = [
        "user",
        "stripe_account_id",
        "onboarding_status",
        "charges_enabled",
        "payouts_enabled",
        "created_at",
    ]
    list_filter = ["onboarding_status", "charges_enabled", "payouts_enabled"]
    search_fields = ["user__username", "user__email", "stripe_account_id"]
    readonly_fields = [
        "stripe_account_id",
        "charges_enabled",
        "payouts_enabled",
        "details_submitted",
        "created_at",
        "updated_at",
    ]


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = [
        "id",
        "booking",
        "sponsor",
        "office",
        "payment_type",
        "status",
        "amount",
        "created_at",
    ]
    list_filter = ["payment_type", "status", "created_at"]
    search_fields = [
        "booking__id",
        "sponsor__username",
        "office__username",
        "stripe_payment_intent_id",
    ]
    readonly_fields = [
        "stripe_payment_intent_id",
        "stripe_charge_id",
        "stripe_refund_id",
        "receipt_url",
        "created_at",
        "updated_at",
    ]
    fieldsets = (
        (
            "References",
            {
                "fields": ("booking", "sponsor", "office"),
            },
        ),
        (
            "Payment Details",
            {
                "fields": (
                    "payment_type",
                    "status",
                    "amount",
                    "platform_fee",
                    "office_amount",
                ),
            },
        ),
        (
            "Additional Fees",
            {
                "fields": (
                    "delivery_fee",
                    "visa_processing_fee",
                    "vat_amount",
                    "vat_rate",
                ),
            },
        ),
        (
            "Stripe References",
            {
                "fields": (
                    "stripe_payment_intent_id",
                    "stripe_charge_id",
                    "transfer_group",
                    "receipt_url",
                ),
            },
        ),
        (
            "Refund Info",
            {
                "fields": (
                    "refunded_amount",
                    "refund_reason",
                    "stripe_refund_id",
                ),
            },
        ),
        (
            "Metadata",
            {
                "fields": ("failure_message", "metadata", "created_at", "updated_at"),
                "classes": ("collapse",),
            },
        ),
    )


@admin.register(RefundRequest)
class RefundRequestAdmin(admin.ModelAdmin):
    list_display = [
        "id",
        "booking",
        "refund_type",
        "status",
        "original_amount",
        "refund_amount",
        "created_at",
    ]
    list_filter = ["refund_type", "status", "refund_method", "created_at"]
    search_fields = ["booking__id", "reason"]
    readonly_fields = ["trial_deduction", "processed_at", "created_at", "updated_at"]
    fieldsets = (
        (
            "Request Info",
            {
                "fields": (
                    "payment",
                    "booking",
                    "refund_type",
                    "status",
                    "refund_method",
                ),
            },
        ),
        (
            "Financial Details",
            {
                "fields": (
                    "original_amount",
                    "trial_days_used",
                    "daily_trial_fee",
                    "trial_deduction",
                    "refund_amount",
                ),
            },
        ),
        (
            "Bank Details",
            {
                "fields": ("bank_account_name", "bank_account_number", "bank_name"),
                "classes": ("collapse",),
            },
        ),
        (
            "Reason & Notes",
            {
                "fields": ("reason", "admin_notes"),
            },
        ),
        (
            "Processing",
            {
                "fields": ("processing_days", "processed_at"),
            },
        ),
    )


@admin.register(Contract)
class ContractAdmin(admin.ModelAdmin):
    list_display = [
        "contract_number",
        "booking",
        "sponsor_signature_name",
        "sponsor_accepted_at",
        "created_at",
    ]
    search_fields = ["contract_number", "sponsor_signature_name"]
    readonly_fields = ["contract_number", "created_at"]
