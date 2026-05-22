from django.contrib.auth.tokens import default_token_generator
from django.utils.http import urlsafe_base64_encode, urlsafe_base64_decode
from django.utils.encoding import force_bytes, force_str
from django.core.mail import send_mail
from django.conf import settings
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import AllowAny
from .models import User


from notifications.utils import send_notification_email


class ForgotPasswordView(APIView):
    """
    API endpoint for requesting password reset.
    Sends a reset link to the user's email.
    """

    permission_classes = [AllowAny]

    def post(self, request):
        email = request.data.get("email")

        if not email:
            return Response(
                {"message": "البريد الإلكتروني مطلوب"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            user = User.objects.get(email=email)

            # Generate token
            token = default_token_generator.make_token(user)
            uid = urlsafe_base64_encode(force_bytes(user.pk))

            # Create reset link (adjust domain for production)
            frontend_url = getattr(
                settings, "FRONTEND_URL", "http://localhost:3000"
            ).rstrip("/")
            lang = getattr(user, "preferred_language", "ar")

            # The frontend structure is app/[locale]/(main)/auth/reset-password/page.tsx
            # Route groups like (main) are omitted from the URL
            reset_link = (
                f"{frontend_url}/{lang}/auth/reset-password?uid={uid}&token={token}"
            )

            # Prepare email translations
            translations = {
                "ar": {
                    "subject": "إعادة تعيين كلمة المرور - ساهِل",
                    "message": f"مرحباً {user.first_name},<br><br>لإعادة تعيين كلمة المرور، انقر على الرابط التالي:<br><a href='{reset_link}'>{reset_link}</a><br><br>إذا لم تطلب إعادة تعيين كلمة المرور، يرجى تجاهل هذه الرسالة.",
                },
                "en": {
                    "subject": "Password Reset - Saahil",
                    "message": f"Hello {user.first_name},<br><br>To reset your password, click the following link:<br><a href='{reset_link}'>{reset_link}</a><br><br>If you did not request a password reset, please ignore this message.",
                },
                "ur": {
                    "subject": "پاس ورڈ دوبارہ ترتیب دیں - ساہل",
                    "message": f"ہیلو {user.first_name}،<br><br>اپنا پاس ورڈ ری سیٹ کرنے کے لیے، درج ذیل لنک پر کلک کریں:<br><a href='{reset_link}'>{reset_link}</a><br><br>اگر آپ نے پاس ورڈ ری سیٹ کرنے کی درخواست نہیں کی ہے، تو براہ کرم اس پیغام کو نظر انداز کریں۔",
                },
            }

            texts = translations.get(lang, translations["ar"])

            # Send email using Resend API (via notifications utility)
            email_sent = send_notification_email(
                to_email=email, subject=texts["subject"], html_content=texts["message"]
            )

            if not email_sent:
                # In development or if Resend fails, check console
                print(f"DEBUG: Password reset link for {email}: {reset_link}")

            return Response(
                {
                    "message": "تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني"
                },
                status=status.HTTP_200_OK,
            )

        except User.DoesNotExist:
            # Don't reveal if email exists or not for security
            return Response(
                {
                    "message": "تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني"
                },
                status=status.HTTP_200_OK,
            )


class ResetPasswordView(APIView):
    """
    API endpoint for resetting password with token.
    """

    permission_classes = [AllowAny]

    def post(self, request):
        uid = request.data.get("uid")
        token = request.data.get("token")
        password = request.data.get("password")
        password2 = request.data.get("password2")

        if not all([uid, token, password, password2]):
            return Response(
                {"message": "جميع الحقول مطلوبة"}, status=status.HTTP_400_BAD_REQUEST
            )

        if password != password2:
            return Response(
                {"password2": ["كلمات المرور غير متطابقة"]},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if len(password) < 8:
            return Response(
                {"password": ["كلمة المرور يجب أن تكون 8 أحرف على الأقل"]},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            # Decode user ID
            user_id = force_str(urlsafe_base64_decode(uid))
            user = User.objects.get(pk=user_id)

            # Verify token
            if not default_token_generator.check_token(user, token):
                return Response(
                    {"message": "رابط إعادة التعيين غير صالح أو منتهي الصلاحية"},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            # Set new password
            user.set_password(password)
            user.save()

            return Response(
                {"message": "تم تحديث كلمة المرور بنجاح"}, status=status.HTTP_200_OK
            )

        except (TypeError, ValueError, OverflowError, User.DoesNotExist):
            return Response(
                {"message": "رابط إعادة التعيين غير صالح"},
                status=status.HTTP_400_BAD_REQUEST,
            )
