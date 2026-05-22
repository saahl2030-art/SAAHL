from django.contrib import admin

from .models import Notification


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ["recipient", "title", "is_read", "created_at"]
    list_filter = ["is_read", "created_at"]
    search_fields = ["recipient__username", "title", "message"]
    readonly_fields = ["created_at"]

    def changelist_view(self, request, extra_context=None):
        extra_context = extra_context or {}
        extra_context["additional_message"] = (
            "To send a notification to multiple users, go to the Users page and use the 'Send Notification' action."
        )
        return super().changelist_view(request, extra_context=extra_context)
