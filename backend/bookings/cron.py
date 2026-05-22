"""
Cron job views for handling scheduled booking events.

These views are designed to be triggered by external cron services via GET requests.
Example: https://your-domain.com/api/bookings/cron/process-events/

Recommended cron schedule: Every 5-15 minutes.
"""

from django.utils import timezone
from django.conf import settings
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from .models import Booking
from maids.models import Maid
from kafala.models import KafalaPost
from notifications.models import Notification
from notifications.utils import send_notification_email

TRANSLATIONS = {
    "ar": {
        "expired_res_title": "انتهت صلاحية الحجز",
        "expired_res_sponsor_msg": "انتهت صلاحية حجزك للعاملة {maid_name}. لم يتم تأكيد الحجز خلال المدة المحددة (3 ساعات).",
        "rebook_msg": "يمكنك إعادة حجز العاملة إذا كانت لا تزال متوفرة.",
        "view_bookings": "عرض الحجوزات",
        "expired_res_office_msg": "انتهت صلاحية حجز العاملة {maid_name} من الكفيل {sponsor_name}. تم إعادة حالة العاملة إلى متاحة.",
        "trial_ended_title": "انتهاء فترة التجربة",
        "trial_ended_sponsor_msg": "انتهت فترة تجربة العاملة {maid_name}. يرجى اختيار إتمام الحجز أو الإرجاع أو الاستبدال.",
        "available_options": "الخيارات المتاحة لك:",
        "option_complete": "إتمام الحجز: دفع المبلغ المتبقي وإتمام العقد",
        "option_return": "الإرجاع: إرجاع العاملة واسترداد المبلغ المتبقي",
        "option_replace": "الاستبدال: استبدال العاملة بعاملة أخرى",
        "take_action": "اتخاذ الإجراء",
        "trial_ended_office_msg": "انتهت فترة تجربة العاملة {maid_name} مع الكفيل {sponsor_name}. في انتظار قرار الكفيل بخصوص إتمام أو إرجاع أو استبدال العاملة.",
        "kafala_expired_title": "انتهت صلاحية إعلان التنازل",
        "kafala_expired_msg": "انتهت مدة عرض إعلان التنازل للعاملة {post_name}. تم إخفاء الإعلان من القائمة العامة.",
        "reactivate_msg": "إذا كنت ترغب في إعادة تفعيل الإعلان، يرجى إنشاء طلب جديد.",
        "view_requests": "عرض طلباتي",
    },
    "en": {
        "expired_res_title": "Booking Expired",
        "expired_res_sponsor_msg": "Your booking for {maid_name} has expired. The booking was not confirmed within the specified time (3 hours).",
        "rebook_msg": "You can re-book the worker if she is still available.",
        "view_bookings": "View Bookings",
        "expired_res_office_msg": "Booking for {maid_name} by sponsor {sponsor_name} has expired. The worker status has been set back to available.",
        "trial_ended_title": "Trial Period Ended",
        "trial_ended_sponsor_msg": "The trial period for {maid_name} has ended. Please choose to complete booking, return, or replace.",
        "available_options": "Your available options:",
        "option_complete": "Complete Booking: Pay remaining amount and complete contract",
        "option_return": "Return: Return worker and refund remaining amount",
        "option_replace": "Replacement: Replace worker with another",
        "take_action": "Take Action",
        "trial_ended_office_msg": "The trial period for {maid_name} with sponsor {sponsor_name} has ended. Waiting for sponsor's decision regarding completion, return, or replacement.",
        "kafala_expired_title": "Kafala Transfer Post Expired",
        "kafala_expired_msg": "The display period for {post_name}'s transfer post has expired. The post has been hidden from the public list.",
        "reactivate_msg": "If you wish to reactivate the post, please create a new request.",
        "view_requests": "View My Requests",
    },
    "ur": {
        "expired_res_title": "بکنگ کی میعاد ختم ہو گئی",
        "expired_res_sponsor_msg": "{maid_name} کے لیے آپ کی بکنگ کی میعاد ختم ہو گئی ہے۔ بکنگ کی تصدیق مقررہ وقت (3 گھنٹے) کے اندر نہیں کی گئی تھی۔",
        "rebook_msg": "اگر کارکن اب بھی دستیاب ہے تو آپ اسے دوبارہ بک کر سکتے ہیں۔",
        "view_bookings": "بکنگ دیکھیں",
        "expired_res_office_msg": "کفیل {sponsor_name} کی جانب سے {maid_name} کی بکنگ کی میعاد ختم ہو گئی ہے۔ کارکن کی حیثیت دوبارہ دستیاب پر سیٹ کر دی گئی ہے۔",
        "trial_ended_title": "آزمائشی مدت ختم ہو گئی",
        "trial_ended_sponsor_msg": "{maid_name} کی آزمائشی مدت ختم ہو گئی ہے۔ براہ کرم بکنگ مکمل کرنے، واپس کرنے یا تبدیل کرنے کا انتخاب کریں۔",
        "available_options": "آپ کے لیے دستیاب اختیارات:",
        "option_complete": "بکنگ مکمل کریں: باقی رقم ادا کریں اور معاہدہ مکمل کریں",
        "option_return": "واپسی: کارکن کو واپس کریں اور باقی رقم واپس لیں",
        "option_replace": "تبدیلی: کارکن کو دوسرے کے ساتھ تبدیل کریں",
        "take_action": "کارروائی کریں",
        "trial_ended_office_msg": "کفیل {sponsor_name} کے ساتھ {maid_name} کی آزمائشی مدت ختم ہو گئی ہے۔ مکمل کرنے، واپسی یا تبدیلی کے حوالے سے کفیل کے فیصلے کا انتظار ہے۔",
        "kafala_expired_title": "کفالہ ٹرانسفر پوسٹ کی میعاد ختم ہو گئی",
        "kafala_expired_msg": "{post_name} کی منتقلی کی پوسٹ کی نمائش کی مدت ختم ہو گئی ہے۔ پوسٹ کو عوامی فہرست سے چھپا دیا گیا ہے۔",
        "reactivate_msg": "اگر آپ پوسٹ کو دوبارہ فعال کرنا چاہتے ہیں تو براہ کرم ایک نئی درخواست بنائیں۔",
        "view_requests": "میری درخواستیں دیکھیں",
    },
}


def get_text(key, lang="ar", **kwargs):
    """Retrieve translated text."""
    lang_translations = TRANSLATIONS.get(lang, TRANSLATIONS["ar"])
    text = lang_translations.get(key, key)
    if isinstance(text, str):
        return text.format(**kwargs)
    return text


def _get_frontend_url():
    """Get the frontend URL from settings."""
    return getattr(settings, "FRONTEND_URL", "http://localhost:3000")


def _notify_user(user, title, message, link, email_html=None):
    """Create notification and optionally send email."""
    # Check if user has notifications enabled (for sponsors)
    should_notify = True
    if (
        hasattr(user, "sponsor_profile")
        and not user.sponsor_profile.notifications_enabled
    ):
        should_notify = False

    if should_notify:
        Notification.objects.create(
            recipient=user,
            title=title,
            message=message,
            link=link,
        )

        if user.email and email_html:
            send_notification_email(
                to_email=user.email,
                subject=title,
                html_content=email_html,
            )


def process_expired_reservations():
    """
    Process expired reservations (3-hour window passed).

    - Find bookings with status RESERVED where reservation_expiry is past
    - Update status to EXPIRED
    - Make the maid available again
    - Notify sponsor and office
    """
    now = timezone.now()
    frontend_url = _get_frontend_url()

    expired_reservations = Booking.objects.filter(
        status=Booking.Status.RESERVED,
        reservation_expiry__lte=now,
        reservation_expiry__isnull=False,
    ).select_related("sponsor", "maid", "maid__office")

    count = 0
    for booking in expired_reservations:
        # Update booking status
        booking.status = Booking.Status.EXPIRED
        booking.save(update_fields=["status", "updated_at"])

        # Make maid available again
        maid = booking.maid
        maid.status = Maid.Status.AVAILABLE
        maid.save(update_fields=["status", "updated_at"])

        # Notify Sponsor
        sponsor = booking.sponsor
        sponsor_lang = getattr(sponsor, "preferred_language", "ar")

        sponsor_title = get_text("expired_res_title", sponsor_lang)
        sponsor_message = get_text(
            "expired_res_sponsor_msg", sponsor_lang, maid_name=maid.full_name
        )
        rebook_msg = get_text("rebook_msg", sponsor_lang)
        view_bookings_text = get_text("view_bookings", sponsor_lang)

        sponsor_link = "/dashboard/sponsor/bookings"
        sponsor_email = f"""
            <div dir="{"rtl" if sponsor_lang in ["ar", "ur"] else "ltr"}" style="text-align: {"right" if sponsor_lang in ["ar", "ur"] else "left"};">
                <h2>{sponsor_title}</h2>
                <p>{sponsor_message}</p>
                <p>{rebook_msg}</p>
                <p><a href="{frontend_url}{sponsor_link}">{view_bookings_text}</a></p>
            </div>
        """
        _notify_user(
            sponsor, sponsor_title, sponsor_message, sponsor_link, sponsor_email
        )

        # Notify Office
        office = maid.office
        office_lang = getattr(office, "preferred_language", "ar")

        sponsor_name = sponsor.username
        if hasattr(sponsor, "sponsor_profile") and sponsor.sponsor_profile.full_name:
            sponsor_name = sponsor.sponsor_profile.full_name

        office_title = get_text("expired_res_title", office_lang)
        office_message = get_text(
            "expired_res_office_msg",
            office_lang,
            maid_name=maid.full_name,
            sponsor_name=sponsor_name,
        )
        office_link = "/dashboard/office/bookings"
        view_bookings_text_office = get_text("view_bookings", office_lang)

        office_email = f"""
            <div dir="{"rtl" if office_lang in ["ar", "ur"] else "ltr"}" style="text-align: {"right" if office_lang in ["ar", "ur"] else "left"};">
                <h2>{office_title}</h2>
                <p>{office_message}</p>
                <p><a href="{frontend_url}{office_link}">{view_bookings_text_office}</a></p>
            </div>
        """
        Notification.objects.create(
            recipient=office,
            title=office_title,
            message=office_message,
            link=office_link,
        )
        if office.email:
            send_notification_email(
                to_email=office.email,
                subject=office_title,
                html_content=office_email,
            )

        count += 1

    return count


def process_trial_endings():
    """
    Process trial period endings.

    - Find bookings with status CONFIRMED_TRIAL where trial_end_date is today or past
    - Notify sponsor and office about trial ending
    - The actual completion/return decision is left to the users
    """
    today = timezone.now().date()
    frontend_url = _get_frontend_url()

    # Find trials that have ended (trial_end_date is today or past)
    ended_trials = Booking.objects.filter(
        status=Booking.Status.CONFIRMED_TRIAL,
        trial_end_date__lte=today,
        trial_end_date__isnull=False,
    ).select_related("sponsor", "maid", "maid__office")

    count = 0
    for booking in ended_trials:
        maid = booking.maid
        sponsor = booking.sponsor
        office = maid.office

        # Check if we already notified today (avoid duplicate notifications)
        # We check for any notification with similar title created today
        existing_notification = Notification.objects.filter(
            recipient=sponsor,
            title__contains="انتهاء فترة التجربة",
            created_at__date=today,
        ).exists()

        if existing_notification:
            continue

        # Notify Sponsor
        sponsor_lang = getattr(sponsor, "preferred_language", "ar")
        sponsor_name = sponsor.username
        if hasattr(sponsor, "sponsor_profile") and sponsor.sponsor_profile.full_name:
            sponsor_name = sponsor.sponsor_profile.full_name

        sponsor_title = get_text("trial_ended_title", sponsor_lang)
        sponsor_message = get_text(
            "trial_ended_sponsor_msg", sponsor_lang, maid_name=maid.full_name
        )

        available_options_text = get_text("available_options", sponsor_lang)
        option_complete = get_text("option_complete", sponsor_lang)
        option_return = get_text("option_return", sponsor_lang)
        option_replace = get_text("option_replace", sponsor_lang)
        take_action_text = get_text("take_action", sponsor_lang)

        sponsor_link = "/dashboard/sponsor/bookings"
        sponsor_email = f"""
            <div dir="{"rtl" if sponsor_lang in ["ar", "ur"] else "ltr"}" style="text-align: {"right" if sponsor_lang in ["ar", "ur"] else "left"};">
                <h2>{sponsor_title}</h2>
                <p>{sponsor_message}</p>
                <p>{available_options_text}</p>
                <ul>
                    <li>{option_complete}</li>
                    <li>{option_return}</li>
                    <li>{option_replace}</li>
                </ul>
                <p><a href="{frontend_url}{sponsor_link}">{take_action_text}</a></p>
            </div>
        """
        _notify_user(
            sponsor, sponsor_title, sponsor_message, sponsor_link, sponsor_email
        )

        # Notify Office
        office_lang = getattr(office, "preferred_language", "ar")
        office_title = get_text("trial_ended_title", office_lang)
        office_message = get_text(
            "trial_ended_office_msg",
            office_lang,
            maid_name=maid.full_name,
            sponsor_name=sponsor_name,
        )
        office_link = "/dashboard/office/bookings"
        view_bookings_text_office = get_text("view_bookings", office_lang)

        office_email = f"""
            <div dir="{"rtl" if office_lang in ["ar", "ur"] else "ltr"}" style="text-align: {"right" if office_lang in ["ar", "ur"] else "left"};">
                <h2>{office_title}</h2>
                <p>{office_message}</p>
                <p><a href="{frontend_url}{office_link}">{view_bookings_text_office}</a></p>
            </div>
        """
        Notification.objects.create(
            recipient=office,
            title=office_title,
            message=office_message,
            link=office_link,
        )
        if office.email:
            send_notification_email(
                to_email=office.email,
                subject=office_title,
                html_content=office_email,
            )

        count += 1

    return count


def process_expired_kafala_posts():
    """
    Process expired Kafala posts.

    - Find posts with is_active=True where expiry_date is past
    - Set is_active to False
    - Notify sponsor
    """
    today = timezone.now().date()
    frontend_url = _get_frontend_url()

    expired_posts = KafalaPost.objects.filter(
        is_active=True,
        expiry_date__lt=today,
    ).select_related("sponsor")

    count = 0
    for post in expired_posts:
        # Deactivate post
        post.is_active = False
        post.save(update_fields=["is_active"])

        # Notify Sponsor if exists
        if post.sponsor:
            sponsor = post.sponsor
            sponsor_lang = getattr(sponsor, "preferred_language", "ar")

            sponsor_title = get_text("kafala_expired_title", sponsor_lang)
            sponsor_message = get_text(
                "kafala_expired_msg", sponsor_lang, post_name=post.name
            )
            reactivate_msg = get_text("reactivate_msg", sponsor_lang)
            view_requests_text = get_text("view_requests", sponsor_lang)

            sponsor_link = "/dashboard/kafala-transfer"  # Or my-posts page if it exists
            sponsor_email = f"""
                <div dir="{"rtl" if sponsor_lang in ["ar", "ur"] else "ltr"}" style="text-align: {"right" if sponsor_lang in ["ar", "ur"] else "left"};">
                    <h2>{sponsor_title}</h2>
                    <p>{sponsor_message}</p>
                    <p>{reactivate_msg}</p>
                    <p><a href="{frontend_url}{sponsor_link}">{view_requests_text}</a></p>
                </div>
            """
            _notify_user(
                sponsor, sponsor_title, sponsor_message, sponsor_link, sponsor_email
            )

        count += 1

    return count


@api_view(["GET"])
@permission_classes([AllowAny])
def process_booking_events(request):
    """
    Cron endpoint to process scheduled booking events.

    This endpoint should be called periodically (every 5-15 minutes) by an external
    cron service (e.g., cron-job.org, Vercel Cron, Railway Cron, etc.).

    Security: You may want to add a secret token check for production:
    Example: if request.GET.get("token") != settings.CRON_SECRET_TOKEN:
                return Response({"error": "Unauthorized"}, status=401)

    Processes:
    1. Expired reservations (3-hour window passed) -> Mark as EXPIRED, release maid
    2. Trial period endings -> Notify users to take action

    Returns:
        JSON response with summary of processed events.
    """
    # Optional: Add token-based security for production
    # cron_token = request.GET.get("token")
    # if cron_token != getattr(settings, "CRON_SECRET_TOKEN", None):
    #     return Response({"error": "Unauthorized"}, status=401)

    try:
        expired_count = process_expired_reservations()
        trial_count = process_trial_endings()
        kafala_count = process_expired_kafala_posts()

        return Response(
            {
                "success": True,
                "message": "Cron job executed successfully",
                "results": {
                    "expired_reservations_processed": expired_count,
                    "trial_endings_notified": trial_count,
                    "expired_kafala_posts_processed": kafala_count,
                },
                "timestamp": timezone.now().isoformat(),
            }
        )
    except Exception as e:
        return Response(
            {
                "success": False,
                "error": str(e),
                "timestamp": timezone.now().isoformat(),
            },
            status=500,
        )


@api_view(["GET"])
@permission_classes([AllowAny])
def cron_health_check(request):
    """
    Simple health check endpoint for the cron system.
    Returns current server time and pending events count.
    """
    now = timezone.now()
    today = now.date()

    pending_expired = Booking.objects.filter(
        status=Booking.Status.RESERVED,
        reservation_expiry__lte=now,
        reservation_expiry__isnull=False,
    ).count()

    pending_trial_endings = Booking.objects.filter(
        status=Booking.Status.CONFIRMED_TRIAL,
        trial_end_date__lte=today,
        trial_end_date__isnull=False,
    ).count()

    pending_kafka_expired = KafalaPost.objects.filter(
        is_active=True,
        expiry_date__lt=today,
    ).count()

    return Response(
        {
            "status": "healthy",
            "server_time": now.isoformat(),
            "pending_events": {
                "expired_reservations": pending_expired,
                "trial_endings": pending_trial_endings,
                "kafka_expired": pending_kafka_expired,
            },
        }
    )
