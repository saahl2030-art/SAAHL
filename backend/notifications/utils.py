import resend
from django.conf import settings
import logging

logger = logging.getLogger(__name__)


def send_notification_email(to_email, subject, html_content):
    """
    Send an email using Resend API.
    """
    if not settings.RESEND_API_KEY:
        logger.warning("RESEND_API_KEY is not set. Email sending skipped.")
        return

    resend.api_key = settings.RESEND_API_KEY

    try:
        # You might want to configure the 'from' address in settings
        from_email = getattr(settings, "DEFAULT_FROM_EMAIL", "onboarding@resend.dev")

        params = {
            "from": from_email,
            "to": to_email,
            "subject": subject,
            "html": html_content,
        }

        email = resend.Emails.send(params)
        logger.info(f"Email sent to {to_email}: {email}")
        return email
    except Exception as e:
        logger.error(f"Failed to send email to {to_email}: {e}")
        return None


def create_notification(recipient, title, message, link=None, send_email=False):
    """
    Create a notification record and optionally send an email.
    """
    from .models import Notification

    notification = Notification.objects.create(
        recipient=recipient, title=title, message=message, link=link
    )

    if send_email and recipient.email:
        subject = title

        # Determine link text based on language
        lang = getattr(recipient, "preferred_language", "ar")
        link_texts = {
            "en": "Click here for more details",
            "ar": "انقر هنا لمزيد من التفاصيل",
            "ur": "مزید تفصیلات کے لیے یہاں کلک کریں",
        }
        link_text = link_texts.get(lang, link_texts["ar"])

        html_content = f"<p>{message}</p>"
        if link:
            html_content += f'<p><a href="{link}">{link_text}</a></p>'
        send_notification_email(recipient.email, subject, html_content)

    return notification
