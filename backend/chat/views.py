from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Q, Max
from django.shortcuts import get_object_or_404
from .models import Conversation, Message, MessageAttachment
from .serializers import (
    ConversationSerializer,
    ConversationDetailSerializer,
    MessageSerializer,
    MessageCreateSerializer,
)
import pusher
from django.conf import settings


# Initialize Pusher only if credentials are provided
pusher_client = None
if all([settings.PUSHER_APP_ID, settings.PUSHER_KEY, settings.PUSHER_SECRET]):
    pusher_client = pusher.Pusher(
        app_id=settings.PUSHER_APP_ID,
        key=settings.PUSHER_KEY,
        secret=settings.PUSHER_SECRET,
        cluster=settings.PUSHER_CLUSTER,
        ssl=True,
    )


class ConversationViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing conversations
    """

    permission_classes = [IsAuthenticated]
    serializer_class = ConversationSerializer

    def get_queryset(self):
        """Get conversations for the current user"""
        user = self.request.user
        return Conversation.objects.filter(
            Q(participant_1=user) | Q(participant_2=user)
        ).distinct()

    def get_serializer_class(self):
        """Use detailed serializer for retrieve action"""
        if self.action == "retrieve":
            return ConversationDetailSerializer
        return ConversationSerializer

    @action(detail=False, methods=["post"])
    def start_conversation(self, request):
        """
        Start a conversation with another user
        Expected data: {"user_id": int}
        """
        user_id = request.data.get("user_id")
        if not user_id:
            return Response(
                {"error": "user_id is required"}, status=status.HTTP_400_BAD_REQUEST
            )

        from users.models import User

        try:
            other_user = User.objects.get(id=user_id)
        except User.DoesNotExist:
            return Response(
                {"error": "User not found"}, status=status.HTTP_404_NOT_FOUND
            )

        # Check if conversation already exists
        conversation = Conversation.objects.filter(
            (Q(participant_1=request.user) & Q(participant_2=other_user))
            | (Q(participant_1=other_user) & Q(participant_2=request.user))
        ).first()

        if not conversation:
            # Create new conversation
            # Ensure consistent ordering: lower user ID as participant_1
            if request.user.id < other_user.id:
                conversation = Conversation.objects.create(
                    participant_1=request.user, participant_2=other_user
                )
            else:
                conversation = Conversation.objects.create(
                    participant_1=other_user, participant_2=request.user
                )

        serializer = ConversationDetailSerializer(
            conversation, context={"request": request}
        )
        return Response(serializer.data, status=status.HTTP_200_OK)

    @action(detail=True, methods=["get"])
    def messages(self, request, pk=None):
        """
        Get all messages in a conversation
        """
        conversation = self.get_object()

        # Verify user is a participant
        if request.user not in [conversation.participant_1, conversation.participant_2]:
            return Response(
                {"error": "You are not a participant in this conversation"},
                status=status.HTTP_403_FORBIDDEN,
            )

        messages = conversation.messages.all()
        serializer = MessageSerializer(
            messages, many=True, context={"request": request}
        )
        return Response(serializer.data)

    @action(detail=True, methods=["post"])
    def mark_as_read(self, request, pk=None):
        """
        Mark all messages in a conversation as read
        """
        conversation = self.get_object()

        # Verify user is a participant
        if request.user not in [conversation.participant_1, conversation.participant_2]:
            return Response(
                {"error": "You are not a participant in this conversation"},
                status=status.HTTP_403_FORBIDDEN,
            )

        # Mark all received messages as read
        conversation.messages.filter(receiver=request.user, is_read=False).update(
            is_read=True
        )

        # Notify other participant via Pusher
        if pusher_client:
            try:
                channel_name = f"conversation-{conversation.id}"
                pusher_client.trigger(
                    channel_name,
                    "conversation-read",
                    {"conversation_id": conversation.id, "read_by": request.user.id},
                )
            except Exception as e:
                print(f"Pusher error: {e}")

        return Response({"status": "Messages marked as read"})


class MessageViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing messages
    """

    permission_classes = [IsAuthenticated]
    serializer_class = MessageSerializer

    def get_queryset(self):
        """Get messages for conversations the user is part of"""
        user = self.request.user
        return (
            Message.objects.filter(Q(sender=user) | Q(receiver=user))
            .select_related("sender", "receiver", "conversation")
            .prefetch_related("attachments")
        )

    def get_serializer_class(self):
        """Use create serializer for create action"""
        if self.action == "create":
            return MessageCreateSerializer
        return MessageSerializer

    def create(self, request, *args, **kwargs):
        """
        Send a message in a conversation
        """
        conversation_id = request.data.get("conversation")

        if not conversation_id:
            return Response(
                {"error": "conversation is required"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        conversation = get_object_or_404(Conversation, id=conversation_id)

        # Verify user is a participant
        if request.user not in [conversation.participant_1, conversation.participant_2]:
            return Response(
                {"error": "You are not a participant in this conversation"},
                status=status.HTTP_403_FORBIDDEN,
            )

        # Determine receiver
        receiver = conversation.get_other_participant(request.user)

        # Create message
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        message = serializer.save(sender=request.user, receiver=receiver)

        # Update conversation timestamp
        conversation.save()  # This will update the updated_at field

        # Prepare message data for response and Pusher
        message_serializer = MessageSerializer(message, context={"request": request})
        message_data = message_serializer.data

        # Send real-time notification via Pusher
        if pusher_client:
            try:
                # Send to conversation channel
                channel_name = f"conversation-{conversation.id}"
                pusher_client.trigger(channel_name, "new-message", message_data)

                # Send to receiver's private channel for notifications
                receiver_channel = f"private-user-{receiver.id}"
                pusher_client.trigger(
                    receiver_channel,
                    "new-message-notification",
                    {
                        "conversation_id": conversation.id,
                        "message": message_data,
                        "sender": {
                            "id": request.user.id,
                            "username": request.user.username,
                            "display_name": message_data["sender"]["display_name"],
                        },
                    },
                )
            except Exception as e:
                # Log error but don't fail the request
                print(f"Pusher error: {e}")

        return Response(message_data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"])
    def mark_as_read(self, request, pk=None):
        """
        Mark a single message as read
        """
        message = self.get_object()

        # Verify user is the receiver
        if message.receiver != request.user:
            return Response(
                {"error": "You are not the receiver of this message"},
                status=status.HTTP_403_FORBIDDEN,
            )

        message.is_read = True
        message.save()

        # Notify sender via Pusher
        if pusher_client:
            try:
                channel_name = f"conversation-{message.conversation.id}"
                pusher_client.trigger(
                    channel_name,
                    "message-read",
                    {"message_id": message.id, "read_by": request.user.id},
                )
            except Exception as e:
                print(f"Pusher error: {e}")

        return Response({"status": "Message marked as read"})
