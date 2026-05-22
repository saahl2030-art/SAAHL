from rest_framework import status, generics
from rest_framework.response import Response
from rest_framework.authtoken.models import Token
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.views import APIView
from .serializers import (
    RegisterSerializer,
    LoginSerializer,
    UserDetailSerializer,
    OfficeProfileSerializer,
    SponsorProfileSerializer,
    PublicOfficeProfileSerializer,
)
from .utils import send_verification_email
from django.utils import timezone
from datetime import timedelta

from .models import User, OfficeProfile, SponsorProfile
from django.shortcuts import get_object_or_404


class RegisterView(generics.CreateAPIView):
    """
    API endpoint for user registration.
    Accepts: username, email, password, password2, role, and role-specific fields
    """

    queryset = User.objects.all()
    permission_classes = [AllowAny]
    serializer_class = RegisterSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()

        # Instead of creating token immediately, verify email first
        # Deactivate user until verification
        user.is_active = False
        user.save()

        # Send verification email
        if send_verification_email(user):
            return Response(
                {
                    "message": "Verification code sent to email",
                    "requires_verification": True,
                    "email": user.email,
                },
                status=status.HTTP_200_OK,
            )
        else:
            return Response(
                {"message": "Failed to send verification email"},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )


class LoginView(APIView):
    """
    API endpoint for user login.
    Accepts: username or email, password
    Returns: user details and authentication token
    """

    permission_classes = [AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]

        # Check if user needs verification or 2FA
        # Send verification code
        if send_verification_email(user):
            return Response(
                {
                    "message": "Verification code sent",
                    "requires_verification": True,
                    "email": user.email,
                },
                status=status.HTTP_200_OK,
            )

        return Response(
            {"detail": "Failed to send verification code."},
            status=status.HTTP_500_INTERNAL_SERVER_ERROR,
        )


class LogoutView(APIView):
    """
    API endpoint for user logout.
    Deletes the user's authentication token
    """

    permission_classes = [IsAuthenticated]

    def post(self, request):
        try:
            # Delete the user's token
            request.user.auth_token.delete()
            return Response({"message": "Logout successful"}, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)


class UserDetailView(generics.RetrieveUpdateAPIView):
    """
    API endpoint to retrieve and update user details
    """

    permission_classes = [IsAuthenticated]
    serializer_class = UserDetailSerializer

    def get_object(self):
        return self.request.user


class OfficeProfileView(generics.RetrieveUpdateAPIView):
    """
    API endpoint to retrieve and update office profile
    """

    permission_classes = [IsAuthenticated]
    serializer_class = OfficeProfileSerializer

    def get_object(self):
        # Get or create office profile for the current user
        office_profile, created = OfficeProfile.objects.get_or_create(
            user=self.request.user
        )
        return office_profile

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)

        return Response(serializer.data)


class OfficeVerificationRequestView(APIView):
    """
    API endpoint for offices to request account verification.
    """

    permission_classes = [IsAuthenticated]

    def post(self, request):
        user = request.user
        if user.role != "OFFICE":
            return Response(
                {"error": "Only office users can request verification"},
                status=status.HTTP_403_FORBIDDEN,
            )

        office_profile = user.office_profile
        if office_profile.is_verified:
            return Response(
                {"message": "Account is already verified"}, status=status.HTTP_200_OK
            )

        # Send notification to admins
        from notifications.utils import send_notification_email

        # Ideally fetch admin emails, for now mock or send to a specific one
        # admin_emails = User.objects.filter(role="ADMIN", email__isnull=False).values_list('email', flat=True)
        # For this implementation, we'll assume a support email or the first admin found
        admin = User.objects.filter(is_superuser=True).first()

        # Send notification to admins
        from notifications.utils import send_notification_email

        # Admin Notification
        admin = User.objects.filter(is_superuser=True).first()
        admin_lang = getattr(admin, "preferred_language", "ar") if admin else "ar"

        admin_trans = {
            "ar": {
                "subject": f"طلب تحقق: {user.username}",
                "msg": f"المستخدم <strong>{user.username}</strong> ({user.email}) طلب تحقق الحساب.",
                "instruction": "يرجى التحقق من المستندات في لوحة الإدارة.",
                "view_profile": "عرض الملف",
            },
            "en": {
                "subject": f"Verification Request: {user.username}",
                "msg": f"User <strong>{user.username}</strong> ({user.email}) has requested account verification.",
                "instruction": "Please review the documents in the admin panel.",
                "view_profile": "View Profile",
            },
            "ur": {
                "subject": f"تصدیق کی درخواست: {user.username}",
                "msg": f"صارف <strong>{user.username}</strong> ({user.email}) نے اکاؤنٹ کی تصدیق کی درخواست کی ہے۔",
                "instruction": "براہ کرم ایڈمن پینل میں دستاویزات کا جائزہ لیں۔",
                "view_profile": "پروفائل دیکھیں",
            },
        }

        a_text = admin_trans.get(admin_lang, admin_trans["ar"])
        admin_subject = a_text["subject"]
        admin_html = f"""
        <div dir="{"rtl" if admin_lang in ["ar", "ur"] else "ltr"}" style="text-align: {"right" if admin_lang in ["ar", "ur"] else "left"};">
            <p>{a_text["msg"]}</p>
            <p>{a_text["instruction"]}</p>
            <p><a href="https://sahil-q3qx.onrender.com/admin/users/officeprofile/{office_profile.id}/change/">{a_text["view_profile"]}</a></p>
        </div>
        """

        if admin and admin.email:
            send_notification_email(admin.email, admin_subject, admin_html)

        # User Notification
        user_lang = getattr(user, "preferred_language", "ar")
        user_trans = {
            "ar": {
                "subject": "تم استلام طلب التحقق",
                "msg": "لقد تلقينا طلب التحقق الخاص بك. سيقوم فريقنا بمراجعة المستندات الخاصة بك والتحقق من الحساب عادةً خلال 48 ساعة.",
            },
            "en": {
                "subject": "Verification Request Received",
                "msg": "We have received your verification request. Our team will review your documents and verify the account, usually within 48 hours.",
            },
            "ur": {
                "subject": "تصدیق کی درخواست موصول ہو گئی۔",
                "msg": "ہمیں آپ کی تصدیق کی درخواست موصول ہو گئی ہے۔ ہماری ٹیم آپ کے دستاویزات کا جائزہ لے گی اور اکاؤنٹ کی تصدیق کرے گی، عام طور پر 48 گھنٹوں کے اندر۔",
            },
        }

        u_text = user_trans.get(user_lang, user_trans["ar"])
        send_notification_email(
            user.email,
            u_text["subject"],
            f"""
            <div dir="{"rtl" if user_lang in ["ar", "ur"] else "ltr"}" style="text-align: {"right" if user_lang in ["ar", "ur"] else "left"};">
                <p>{u_text["msg"]}</p>
            </div>
            """,
        )

        return Response(
            {"message": "Verification request submitted successfully"},
            status=status.HTTP_200_OK,
        )


class SponsorProfileView(generics.RetrieveUpdateAPIView):
    """
    API endpoint to retrieve and update sponsor profile
    """

    permission_classes = [IsAuthenticated]
    serializer_class = SponsorProfileSerializer

    def get_object(self):
        # Get or create sponsor profile for the current user
        sponsor_profile, created = SponsorProfile.objects.get_or_create(
            user=self.request.user
        )
        return sponsor_profile

    def update(self, request, *args, **kwargs):
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)

        return Response(serializer.data)


class PublicOfficeProfileView(generics.RetrieveAPIView):
    """
    Public API endpoint to retrieve office profile details by user ID.
    Accessible by anyone (sponsors, guests).
    """

    permission_classes = [AllowAny]
    serializer_class = PublicOfficeProfileSerializer

    def get_object(self):
        user_id = self.kwargs.get("user_id")
        return get_object_or_404(OfficeProfile, user__id=user_id)


class VerifyEmailView(APIView):
    """
    API endpoint to verify email code for registration or login.
    """

    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get("email")
        code = request.data.get("code")

        if not email or not code:
            return Response(
                {"detail": "Email and code are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            user = User.objects.get(email=email)
        except User.DoesNotExist:
            return Response(
                {"detail": "User not found."}, status=status.HTTP_404_NOT_FOUND
            )

        # Check code
        if user.verification_code != code:
            return Response(
                {"detail": "Invalid verification code."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Check expiry (e.g. 15 minutes)
        if user.verification_code_created_at:
            expiry_time = user.verification_code_created_at + timedelta(minutes=15)
            if timezone.now() > expiry_time:
                return Response(
                    {"detail": "Verification code expired."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        # Activate user if not active
        if not user.is_active:
            user.is_active = True

        # Clear code
        user.verification_code = ""
        user.save()

        # Generate token
        token, created = Token.objects.get_or_create(user=user)

        return Response(
            {
                "user": UserDetailSerializer(user).data,
                "token": token.key,
                "message": "Verification successful",
            },
            status=status.HTTP_200_OK,
        )


class DeleteAccountView(APIView):
    """
    API endpoint for user account deletion.
    """

    permission_classes = [IsAuthenticated]

    def delete(self, request):
        user = request.user
        user.delete()
        return Response(
            {"message": "Account deleted successfully"}, status=status.HTTP_200_OK
        )


class CreateSuperuserView(APIView):
    """
    API endpoint to create a superuser with predefined credentials.
    This should only be accessible in development environments or by authorized users.
    """

    permission_classes = [AllowAny]

    def get(self, request):
        # Check if superuser already exists
        if User.objects.filter(username="sys_admin__9XqR_A7").exists():
            return Response(
                {"message": "Superuser already exists"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Create superuser with predefined credentials
        try:
            superuser = User.objects.create_superuser(
                username="sys_admin__9XqR_A7",
                password="Q7!mRk#9@ZL2^pFv$8WcA",
                email="saahl2030@gmail.com",  # Email is optional
            )
            return Response(
                {"message": "Superuser created successfully"},
                status=status.HTTP_201_CREATED,
            )
        except Exception as e:
            return Response(
                {"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR
            )
