from rest_framework import generics, permissions
from rest_framework.response import Response
from django.conf import settings
from .models import Feedback
from .serializers import FeedbackSerializer
from notifications.utils import send_notification_email
from users.models import User


class FeedbackCreateView(generics.CreateAPIView):
    queryset = Feedback.objects.all()
    serializer_class = FeedbackSerializer
    permission_classes = [permissions.IsAuthenticated]

    def perform_create(self, serializer):
        feedback = serializer.save(user=self.request.user)

        # Send email to admin
        admin = User.objects.filter(is_superuser=True).first()
        admin_lang = getattr(admin, "preferred_language", "ar") if admin else "ar"

        translations = {
            "ar": {
                "subject": f"ملاحظات جديدة من {self.request.user.username}",
                "header": "ملاحظات جديدة",
                "user": "المستخدم:",
                "rating": "التقييم:",
                "message": "الرسالة:",
            },
            "en": {
                "subject": f"New feedback from {self.request.user.username}",
                "header": "New Feedback",
                "user": "User:",
                "rating": "Rating:",
                "message": "Message:",
            },
            "ur": {
                "subject": f"{self.request.user.username} کی طرف سے نئی رائے",
                "header": "نئی رائے",
                "user": "صارف:",
                "rating": "درجہ بندی:",
                "message": "پیغام:",
            },
        }

        texts = translations.get(admin_lang, translations["ar"])
        subject = texts["subject"]

        html_content = f"""
        <div dir="{"rtl" if admin_lang in ["ar", "ur"] else "ltr"}" style="text-align: {"right" if admin_lang in ["ar", "ur"] else "left"};">
            <h1>{texts["header"]}</h1>
            <p><strong>{texts["user"]}</strong> {self.request.user.username} ({self.request.user.email})</p>
            <p><strong>{texts["rating"]}</strong> {feedback.rating}</p>
            <p><strong>{texts["message"]}</strong></p>
            <p>{feedback.message}</p>
        </div>
        """

        if admin and admin.email:
            send_notification_email(admin.email, subject, html_content)
