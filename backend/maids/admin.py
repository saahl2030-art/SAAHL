from django.contrib import admin
from .models import Maid, MaidPhoto, MaidExperience, MaidFavorite


class MaidPhotoInline(admin.TabularInline):
    model = MaidPhoto
    extra = 1
    fields = ["photo", "order"]


class MaidExperienceInline(admin.TabularInline):
    model = MaidExperience
    extra = 1
    fields = ["country", "years", "order"]


@admin.register(Maid)
class MaidAdmin(admin.ModelAdmin):
    list_display = [
        "full_name",
        "nationality",
        "age",
        "experience_level",
        "status",
        "office",
        "created_at",
    ]
    list_filter = ["status", "nationality", "experience_level", "created_at"]
    search_fields = ["full_name", "nationality", "office__username"]
    readonly_fields = ["created_at", "updated_at"]
    inlines = [MaidPhotoInline, MaidExperienceInline]

    fieldsets = (
        (
            "Basic Information",
            {
                "fields": (
                    "office",
                    "full_name",
                    "nationality",
                    "age",
                    "experience_level",
                    "identity_document",
                    "skills",
                )
            },
        ),
        (
            "Professional Information",
            {
                "fields": (
                    "supervisor_name",
                    "supervisor_phone",
                )
            },
        ),
        (
            "Pricing Information",
            {
                "fields": (
                    "monthly_salary",
                    "office_fee",
                    "trial_period_days",
                    "trial_period_fee",
                    "guarantee_amount",
                    "delivery_fee_same_area",
                    "delivery_fee_different_area",
                )
            },
        ),
        (
            "Delivery Information",
            {"fields": ("delivery_duration",)},
        ),
        (
            "Status & Media",
            {"fields": ("status", "video")},
        ),
        (
            "Metadata",
            {"fields": ("created_at", "updated_at")},
        ),
    )


@admin.register(MaidPhoto)
class MaidPhotoAdmin(admin.ModelAdmin):
    list_display = ["maid", "order", "uploaded_at"]
    list_filter = ["uploaded_at"]
    search_fields = ["maid__full_name"]


@admin.register(MaidExperience)
class MaidExperienceAdmin(admin.ModelAdmin):
    list_display = ["maid", "country", "years", "order"]
    search_fields = ["maid__full_name", "country"]


@admin.register(MaidFavorite)
class MaidFavoriteAdmin(admin.ModelAdmin):
    list_display = ["user", "maid", "created_at"]
    search_fields = ["user__username", "maid__full_name"]
