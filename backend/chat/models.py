from django.db import models
from django.conf import settings
import uuid


class Conversation(models.Model):
    """
    Represents a conversation between two users (sponsor and office).
    """

    participant_1 = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="conversations_as_participant_1",
    )
    participant_2 = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="conversations_as_participant_2",
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-updated_at"]
        # Ensure a unique conversation between two users
        constraints = [
            models.UniqueConstraint(
                fields=["participant_1", "participant_2"], name="unique_conversation"
            )
        ]

    def __str__(self):
        return f"Conversation between {self.participant_1.username} and {self.participant_2.username}"

    def get_other_participant(self, user):
        """Returns the other participant in the conversation"""
        return self.participant_2 if self.participant_1 == user else self.participant_1

    def get_last_message(self):
        """Returns the last message in the conversation"""
        return self.messages.order_by("-created_at").first()

    def get_unread_count(self, user):
        """Returns the number of unread messages for a user"""
        return self.messages.filter(receiver=user, is_read=False).count()


class Message(models.Model):
    """
    Represents a message in a conversation.
    """

    conversation = models.ForeignKey(
        Conversation, on_delete=models.CASCADE, related_name="messages"
    )
    sender = models.ForeignKey(
        settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="sent_messages"
    )
    receiver = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="received_messages",
    )
    content = models.TextField()
    is_read = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["created_at"]

    def __str__(self):
        return f"Message from {self.sender.username} to {self.receiver.username} at {self.created_at}"


class MessageAttachment(models.Model):
    """
    Represents a file attachment for a message.
    """

    message = models.ForeignKey(
        Message, on_delete=models.CASCADE, related_name="attachments"
    )
    file = models.FileField(upload_to="message_attachments/")
    file_name = models.CharField(max_length=255)
    file_size = models.IntegerField()  # Size in bytes
    file_type = models.CharField(max_length=100)  # MIME type
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Attachment: {self.file_name}"

    @property
    def file_size_formatted(self):
        """Returns formatted file size (e.g., 1.2 MB)"""
        size = self.file_size
        for unit in ["B", "KB", "MB", "GB"]:
            if size < 1024.0:
                return f"{size:.1f} {unit}"
            size /= 1024.0
        return f"{size:.1f} TB"
