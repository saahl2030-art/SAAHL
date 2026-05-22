from rest_framework import serializers
from .models import Conversation, Message, MessageAttachment
from users.models import User


class UserBasicSerializer(serializers.ModelSerializer):
    """Basic user serializer for chat participants"""

    avatar = serializers.SerializerMethodField()
    display_name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "first_name",
            "last_name",
            "avatar",
            "role",
            "display_name",
        ]

    def get_avatar(self, obj):
        """Get user avatar based on role"""
        request = self.context.get("request")
        if obj.role == "SPONSOR" and hasattr(obj, "sponsor_profile"):
            if obj.sponsor_profile.profile_picture:
                if request:
                    return request.build_absolute_uri(
                        obj.sponsor_profile.profile_picture.url
                    )
                return obj.sponsor_profile.profile_picture.url
        elif obj.role == "OFFICE" and hasattr(obj, "office_profile"):
            if obj.office_profile.logo:
                if request:
                    return request.build_absolute_uri(obj.office_profile.logo.url)
                return obj.office_profile.logo.url
        return None

    def get_display_name(self, obj):
        """Get display name based on role"""
        if obj.role == "SPONSOR":
            return f"{obj.first_name} {obj.last_name}".strip() or obj.username
        elif obj.role == "OFFICE":
            # For offices, the office name is stored in first_name
            return obj.first_name or obj.username
        return f"{obj.first_name} {obj.last_name}".strip() or obj.username


class MessageAttachmentSerializer(serializers.ModelSerializer):
    """Serializer for message attachments"""

    file_url = serializers.SerializerMethodField()

    class Meta:
        model = MessageAttachment
        fields = [
            "id",
            "file_url",
            "file_name",
            "file_size",
            "file_type",
            "file_size_formatted",
            "created_at",
        ]
        read_only_fields = ["id", "file_size_formatted", "created_at"]

    def get_file_url(self, obj):
        request = self.context.get("request")
        if obj.file and hasattr(obj.file, "url"):
            if request:
                return request.build_absolute_uri(obj.file.url)
            return obj.file.url
        return None


class MessageSerializer(serializers.ModelSerializer):
    """Serializer for messages"""

    sender = UserBasicSerializer(read_only=True)
    receiver = UserBasicSerializer(read_only=True)
    attachments = MessageAttachmentSerializer(many=True, read_only=True)
    is_own_message = serializers.SerializerMethodField()

    class Meta:
        model = Message
        fields = [
            "id",
            "conversation",
            "sender",
            "receiver",
            "content",
            "is_read",
            "created_at",
            "updated_at",
            "attachments",
            "is_own_message",
        ]
        read_only_fields = ["id", "sender", "receiver", "created_at", "updated_at"]

    def get_is_own_message(self, obj):
        request = self.context.get("request")
        if request and request.user:
            return obj.sender.id == request.user.id
        return False


class MessageCreateSerializer(serializers.ModelSerializer):
    """Serializer for creating messages"""

    attachments = serializers.ListField(
        child=serializers.FileField(), required=False, write_only=True
    )
    content = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = Message
        fields = ["conversation", "content", "attachments"]

    def validate(self, attrs):
        if not attrs.get("content") and not attrs.get("attachments"):
            raise serializers.ValidationError(
                "Message must include either text content or an attachment."
            )
        return attrs

    def create(self, validated_data):
        attachments_data = validated_data.pop("attachments", [])
        message = Message.objects.create(**validated_data)

        # Create attachments
        for file in attachments_data:
            MessageAttachment.objects.create(
                message=message,
                file=file,
                file_name=file.name,
                file_size=file.size,
                file_type=file.content_type or "application/octet-stream",
            )

        return message


class ConversationSerializer(serializers.ModelSerializer):
    """Serializer for conversations"""

    other_participant = serializers.SerializerMethodField()
    last_message = serializers.SerializerMethodField()
    unread_count = serializers.SerializerMethodField()

    class Meta:
        model = Conversation
        fields = [
            "id",
            "other_participant",
            "last_message",
            "unread_count",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def get_other_participant(self, obj):
        request = self.context.get("request")
        if request and request.user:
            other_user = obj.get_other_participant(request.user)
            return UserBasicSerializer(other_user, context=self.context).data
        return None

    def get_last_message(self, obj):
        last_message = obj.get_last_message()
        if last_message:
            return {
                "id": last_message.id,
                "content": last_message.content,
                "created_at": last_message.created_at,
                "is_read": last_message.is_read,
                "sender_id": last_message.sender.id,
            }
        return None

    def get_unread_count(self, obj):
        request = self.context.get("request")
        if request and request.user:
            return obj.get_unread_count(request.user)
        return 0


class ConversationDetailSerializer(ConversationSerializer):
    """Detailed serializer for a single conversation with messages"""

    messages = MessageSerializer(many=True, read_only=True)

    class Meta(ConversationSerializer.Meta):
        fields = ConversationSerializer.Meta.fields + ["messages"]
