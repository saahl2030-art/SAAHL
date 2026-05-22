import random
import string
from django.utils import timezone
from notifications.utils import send_notification_email


def generate_verification_code(length=6):
    return "".join(random.choices(string.digits, k=length))


def send_verification_email(user):
    code = generate_verification_code()
    user.verification_code = code
    user.verification_code_created_at = timezone.now()
    user.save()

    lang = getattr(user, "preferred_language", "ar")

    translations = {
        "ar": {
            "subject": "Your Verification Code - Saahil",
            "hello": "مرحباً",
            "code_msg": "رمز التحقق الخاص بك هو:",
            "instruction": "يرجى إدخال هذا الرمز لإكمال عملية الدخول أو التسجيل.",
            "thanks": "شكراً لك،",
            "team": "فريق ساهِل",
        },
        "en": {
            "subject": "Your Verification Code - Saahil",
            "hello": "Hello",
            "code_msg": "Your verification code is:",
            "instruction": "Please enter this code to complete the login or registration process.",
            "thanks": "Thank you,",
            "team": "Saahil Team",
        },
        "ur": {
            "subject": "آپ کا تصدیقی کوڈ - ساہل",
            "hello": "ہیلو",
            "code_msg": "آپ کا تصدیقی کوڈ ہے:",
            "instruction": "لاگ ان یا رجسٹریشن کے عمل کو مکمل کرنے کے لیے براہ کرم یہ کوڈ درج کریں۔",
            "thanks": "شکریہ،",
            "team": "ساہل ٹیم",
        },
    }

    texts = translations.get(lang, translations["ar"])
    subject = texts["subject"]
    name = user.first_name or user.username

    # HTML content for better presentation
    html_content = f"""
    <div style="font-family: Arial, sans-serif; direction: {"rtl" if lang in ["ar", "ur"] else "ltr"}; text-align: {"right" if lang in ["ar", "ur"] else "left"};">
        <h2>{texts["hello"]} {name}،</h2>
        <p>{texts["code_msg"]}</p>
        <h1 style="letter-spacing: 5px; color: #4F46E5; font-size: 32px;">{code}</h1>
        <p>{texts["instruction"]}</p>
        <p>{texts["thanks"]}<br>{texts["team"]}</p>
    </div>
    """

    # Send email using the Resend utility
    print(f"Sending verification code {code} to {user.email}")  # For debug/logging
    result = send_notification_email(user.email, subject, html_content)

    return result is not None
