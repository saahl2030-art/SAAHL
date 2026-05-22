from rest_framework import viewsets, permissions, status
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from rest_framework.decorators import action
from rest_framework.response import Response
from django.utils import timezone
from django.conf import settings
from django.db.models import Q
from decimal import Decimal
from .models import KafalaPost
from .serializers import KafalaPostSerializer
from .models import KafalaPostPayment
from payments.stripe_service import StripeService


class KafalaPostViewSet(viewsets.ModelViewSet):
    queryset = KafalaPost.objects.all()
    serializer_class = KafalaPostSerializer
    parser_classes = (MultiPartParser, FormParser, JSONParser)

    def get_permissions(self):
        # Allow anonymous users to create posts
        # Update and delete will be handled via edit_token in separate action
        if self.action in ["update", "partial_update", "destroy"]:
            return [permissions.IsAuthenticated()]
        return [permissions.AllowAny()]

    def perform_create(self, serializer):
        serializer.save(
            sponsor=self.request.user if self.request.user.is_authenticated else None,
            # New posts require payment before being listed publicly
            is_active=False,
        )

    def get_queryset(self):
        # Allow listing all active posts
        # If user is sponsor, maybe show their own posts including inactive?
        user = self.request.user
        queryset = super().get_queryset()

        # Apply filters for public list
        # Don't show inactive, future posts or expired posts
        if self.action == "list" and not self.request.query_params.get("my_posts"):
            today = timezone.now().date()
            queryset = queryset.filter(
                is_active=True, start_date__lte=today, expiry_date__gte=today
            )

        if (
            self.action == "list"
            and user.is_authenticated
            and self.request.query_params.get("my_posts")
        ):
            return KafalaPost.objects.filter(sponsor=user)

        return queryset

    @action(detail=False, methods=["post"], url_path="create-with-payment")
    def create_with_payment(self, request):
        """
        Create a Kafala post as inactive and return a Stripe Checkout URL for payment.
        Now supports anonymous users - they will receive an edit_token for future edits.
        """
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        # Save post without sponsor (anonymous user) or with sponsor (logged-in user)
        post: KafalaPost = serializer.save(
            sponsor=request.user if request.user.is_authenticated else None,
            is_active=False,
        )

        # Pricing based on listing duration (days)
        price_map = {
            1: Decimal("30.00"),
            3: Decimal("70.00"),
            7: Decimal("140.00"),
        }
        amount = price_map.get(int(post.listing_duration_days), Decimal("0.00"))
        if amount <= 0:
            post.delete()
            return Response(
                {"error": "باقة غير صالحة"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        frontend_url = getattr(settings, "FRONTEND_URL", "http://localhost:3000")
        # Include edit_token in URLs for anonymous users
        token_param = f"&token={post.edit_token}"
        success_url = f"{frontend_url}/dashboard/kafala-transfer?payment=success&post={post.id}{token_param}"
        cancel_url = f"{frontend_url}/dashboard/kafala-transfer?payment=cancelled&post={post.id}{token_param}"

        checkout_result = StripeService.create_platform_checkout_session(
            amount=amount,
            success_url=success_url,
            cancel_url=cancel_url,
            line_items=[
                {
                    "price_data": {
                        "currency": "aed",
                        "product_data": {
                            "name": "رسوم نشر طلب التنازل",
                            "description": f"باقة {post.listing_duration_days} يوم",
                        },
                        "unit_amount": int(amount * 100),
                    },
                    "quantity": 1,
                }
            ],
            metadata={
                "type": "KAFALA_POST",
                "kafala_post_id": str(post.id),
                "user_id": (
                    str(request.user.id)
                    if request.user.is_authenticated
                    else "anonymous"
                ),
                "label": "رسوم نشر طلب التنازل",
                "edit_token": str(post.edit_token),
            },
        )

        payment = KafalaPostPayment.objects.create(
            sponsor=request.user if request.user.is_authenticated else None,
            post=post,
            amount=amount,
            status=KafalaPostPayment.Status.PENDING,
            stripe_checkout_session_id=checkout_result["session_id"],
            metadata={
                "package_days": int(post.listing_duration_days),
            },
        )

        return Response(
            {
                "post": KafalaPostSerializer(post, context={"request": request}).data,
                "payment_id": payment.id,
                "checkout_url": checkout_result["checkout_url"],
                "amount": str(amount),
                "edit_token": str(
                    post.edit_token
                ),  # Return edit token for anonymous users
                "edit_url": f"{frontend_url}/dashboard/kafala-transfer?edit={post.id}&token={post.edit_token}",
            },
            status=status.HTTP_201_CREATED,
        )

    @action(detail=True, methods=["post"], url_path="pay")
    def create_payment_for_existing(self, request, pk=None):
        """
        Create a new Stripe Checkout session to pay for an existing (inactive) Kafala post.
        Used when a previous payment was cancelled or failed.
        """

        try:
            post = KafalaPost.objects.get(id=pk)
        except KafalaPost.DoesNotExist:
            return Response(
                {"error": "لم يتم العثور على الطلب أو لا تملك الصلاحية"},
                status=status.HTTP_404_NOT_FOUND,
            )

        # Pricing based on listing duration (days)
        price_map = {
            1: Decimal("30.00"),
            3: Decimal("70.00"),
            7: Decimal("140.00"),
        }
        amount = price_map.get(int(post.listing_duration_days), Decimal("0.00"))
        if amount <= 0:
            return Response(
                {"error": "باقة غير صالحة"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        frontend_url = getattr(settings, "FRONTEND_URL", "http://localhost:3000")
        # Include edit_token in URLs if it exists
        token_param = f"&token={post.edit_token}" if post.edit_token else ""
        success_url = f"{frontend_url}/dashboard/kafala-transfer?payment=success&post={post.id}{token_param}"
        cancel_url = f"{frontend_url}/dashboard/kafala-transfer?payment=cancelled&post={post.id}{token_param}"

        checkout_result = StripeService.create_platform_checkout_session(
            amount=amount,
            success_url=success_url,
            cancel_url=cancel_url,
            line_items=[
                {
                    "price_data": {
                        "currency": "aed",
                        "product_data": {
                            "name": "رسوم نشر طلب التنازل",
                            "description": f"باقة {post.listing_duration_days} يوم",
                        },
                        "unit_amount": int(amount * 100),
                    },
                    "quantity": 1,
                }
            ],
            metadata={
                "type": "KAFALA_POST",
                "kafala_post_id": str(post.id),
                "user_id": (
                    str(request.user.id)
                    if request.user.is_authenticated
                    else "anonymous"
                ),
                "label": "رسوم نشر طلب التنازل",
                "edit_token": str(post.edit_token) if post.edit_token else "",
            },
        )

        payment = KafalaPostPayment.objects.create(
            sponsor=request.user if request.user.is_authenticated else post.sponsor,
            post=post,
            amount=amount,
            status=KafalaPostPayment.Status.PENDING,
            stripe_checkout_session_id=checkout_result["session_id"],
            metadata={
                "package_days": int(post.listing_duration_days),
                "retry": True,
            },
        )

        return Response(
            {
                "payment_id": payment.id,
                "checkout_url": checkout_result["checkout_url"],
                "amount": str(amount),
            },
            status=status.HTTP_201_CREATED,
        )

    @action(detail=False, methods=["put", "patch"], url_path="edit-with-token")
    def edit_with_token(self, request):
        """
        Edit a Kafala post using the edit_token (for anonymous users).
        Requires: post_id and edit_token in request data.
        """
        post_id = request.data.get("post_id")
        edit_token = request.data.get("edit_token")

        if not post_id or not edit_token:
            return Response(
                {"error": "معرف المنشور ورمز التعديل مطلوبان"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            post = KafalaPost.objects.get(id=post_id, edit_token=edit_token)
        except KafalaPost.DoesNotExist:
            return Response(
                {"error": "لم يتم العثور على المنشور أو رمز التعديل غير صحيح"},
                status=status.HTTP_404_NOT_FOUND,
            )

        # Use the serializer to update the post
        serializer = self.get_serializer(post, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()

        return Response(
            {
                "post": serializer.data,
                "message": "تم تحديث المنشور بنجاح",
            },
            status=status.HTTP_200_OK,
        )

    @action(detail=False, methods=["delete"], url_path="delete-with-token")
    def delete_with_token(self, request):
        """
        Delete a Kafala post using the edit_token (for anonymous users).
        Requires: post_id and edit_token in query params or request data.
        """
        post_id = request.query_params.get("post_id") or request.data.get("post_id")
        edit_token = request.query_params.get("edit_token") or request.data.get(
            "edit_token"
        )

        if not post_id or not edit_token:
            return Response(
                {"error": "معرف المنشور ورمز التعديل مطلوبان"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            post = KafalaPost.objects.get(id=post_id, edit_token=edit_token)
        except KafalaPost.DoesNotExist:
            return Response(
                {"error": "لم يتم العثور على المنشور أو رمز التعديل غير صحيح"},
                status=status.HTTP_404_NOT_FOUND,
            )

        post.delete()

        return Response(
            {"message": "تم حذف المنشور بنجاح"},
            status=status.HTTP_200_OK,
        )

    @action(detail=False, methods=["get"], url_path="get-with-token")
    def get_with_token(self, request):
        """
        Get a Kafala post using the edit_token (for anonymous users to view their post).
        Requires: post_id and edit_token in query params.
        """
        post_id = request.query_params.get("post_id")
        edit_token = request.query_params.get("edit_token")

        if not post_id or not edit_token:
            return Response(
                {"error": "معرف المنشور ورمز التعديل مطلوبان"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            post = KafalaPost.objects.get(id=post_id, edit_token=edit_token)
        except KafalaPost.DoesNotExist:
            return Response(
                {"error": "لم يتم العثور على المنشور أو رمز التعديل غير صحيح"},
                status=status.HTTP_404_NOT_FOUND,
            )

        serializer = self.get_serializer(post)
        return Response(serializer.data, status=status.HTTP_200_OK)
