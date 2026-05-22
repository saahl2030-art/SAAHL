from django.contrib import admin

from .models import Booking, Review


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = [
        "id",
        "sponsor",
        "maid",
        "status",
        "booking_date",
        "total_amount",
    ]
    list_filter = ["status", "booking_date", "delivery_method"]
    search_fields = ["sponsor__username", "maid__full_name", "id"]
    readonly_fields = ["created_at", "updated_at", "booking_date"]


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ["id", "sponsor", "office", "rating", "created_at"]
    list_filter = ["rating", "created_at"]
    search_fields = ["sponsor__username", "office__username"]
    readonly_fields = ["created_at", "updated_at"]
