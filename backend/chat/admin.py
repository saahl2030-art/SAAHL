# Admin configuration for messages app
from django.contrib import admin
from .models import Conversation, Message, MessageAttachment


@admin.register(Conversation)
class ConversationAdmin(admin.ModelAdmin):
    list_display = ["id", "participant_1", "participant_2", "created_at", "updated_at"]
    list_filter = ["created_at", "updated_at"]
    search_fields = ["participant_1__username", "participant_2__username"]
    readonly_fields = ["created_at", "updated_at"]


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = [
        "id",
        "conversation",
        "sender",
        "receiver",
        "content_preview",
        "is_read",
        "created_at",
    ]
    list_filter = ["is_read", "created_at"]
    search_fields = ["sender__username", "receiver__username", "content"]
    readonly_fields = ["created_at", "updated_at"]

    def content_preview(self, obj):
        return obj.content[:50] + "..." if len(obj.content) > 50 else obj.content

    content_preview.short_description = "Content"


@admin.register(MessageAttachment)
class MessageAttachmentAdmin(admin.ModelAdmin):
    list_display = [
        "id",
        "message",
        "file_name",
        "file_size_formatted",
        "file_type",
        "created_at",
    ]
    list_filter = ["file_type", "created_at"]
    search_fields = ["file_name", "message__content"]
    readonly_fields = ["created_at", "file_size_formatted"]
