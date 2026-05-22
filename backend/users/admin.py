from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from .models import User, OfficeProfile, SponsorProfile
from django.shortcuts import render
from django.contrib import messages
from notifications.utils import create_notification
from django import forms

admin.site.site_header = "Saahil Administration"
admin.site.site_title = "Saahil Admin Portal"
admin.site.index_title = "Welcome to Saahil Admin"


class SendNotificationForm(forms.Form):
    _selected_action = forms.CharField(widget=forms.MultipleHiddenInput)
    title = forms.CharField(max_length=255, label="العنوان")
    message = forms.CharField(widget=forms.Textarea, label="الرسالة")
    link = forms.CharField(max_length=500, required=False, label="الرابط (اختياري)")
    send_email = forms.BooleanField(
        required=False, initial=True, label="إرسال بريد إلكتروني"
    )


@admin.register(User)
class UserAdmin(BaseUserAdmin):
    list_display = ["username", "email", "role", "is_staff", "is_active"]
    list_filter = ["role", "is_staff", "is_active"]
    fieldsets = BaseUserAdmin.fieldsets + (("Role Information", {"fields": ("role",)}),)
    add_fieldsets = BaseUserAdmin.add_fieldsets + (
        ("Role Information", {"fields": ("role",)}),
    )
    actions = ["send_notification_action"]

    def send_notification_action(self, request, queryset):
        if "apply" in request.POST:
            form = SendNotificationForm(request.POST)
            if form.is_valid():
                title = form.cleaned_data["title"]
                message = form.cleaned_data["message"]
                link = form.cleaned_data["link"]
                send_email = form.cleaned_data["send_email"]

                count = 0
                for user in queryset:
                    create_notification(
                        recipient=user,
                        title=title,
                        message=message,
                        link=link,
                        send_email=send_email,
                    )
                    count += 1

                self.message_user(
                    request, f"Successfully sent notifications to {count} users."
                )
                return None
        else:
            form = SendNotificationForm(
                initial={"_selected_action": queryset.values_list("pk", flat=True)}
            )

        return render(
            request,
            "admin/notifications/send_notification.html",
            {"items": queryset, "form": form, "title": "Send Notification"},
        )

    send_notification_action.short_description = "إرسال إشعار للمستخدمين المحددين"


@admin.register(OfficeProfile)
class OfficeProfileAdmin(admin.ModelAdmin):
    list_display = ["user", "subscription_plan", "is_verified"]
    list_filter = ["subscription_plan", "is_verified"]
    search_fields = ["user__username", "user__email"]
    list_editable = ["is_verified"]


@admin.register(SponsorProfile)
class SponsorProfileAdmin(admin.ModelAdmin):
    list_display = ["user", "emirate"]
    list_filter = ["emirate"]
    search_fields = ["user__username", "user__email", "emirate"]
