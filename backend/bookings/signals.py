from django.db.models.signals import post_save, pre_save
from django.dispatch import receiver
from .models import Booking, Review
from notifications.models import Notification
from notifications.utils import send_notification_email
from django.conf import settings

TRANSLATIONS = {
    "ar": {
        "status_map": {
            "RESERVED": "محجوز (3 ساعات)",
            "CONFIRMED_TRIAL": "مؤكد (تحت التجربة)",
            "PROCESSED_FOR_VISA": "تحت إجراءات التأشيرة",
            "COMPLETED": "مكتمل",
            "CANCELLED": "ملغي",
            "RETURNED": "مسترجع",
            "REPLACED": "مستبدل",
            "EXPIRED": "منتهي",
        },
        "new_booking_title": "طلب حجز جديد",
        "new_booking_message": "تم استلام طلب حجز جديد للعاملة {maid_name} من الكفيل {sponsor_name}.",
        "action_required": "إجراء مطلوب: {title}",
        "view_details": "عرض تفاصيل الحجز",
        "booking_sent_title": "تم إرسال طلب الحجز",
        "booking_sent_message": "تم إرسال طلب حجزك للعاملة {maid_name} بنجاح.",
        "office_review_wait": "سنقوم بإعلامك بمجرد مراجعة المكتب لطلبك.",
        "view_my_bookings": "عرض حجوزاتي",
        "completion_message": 'شكرا لإستخدامكم منصة "ساهل". نود إبلاغكم بأنه تم استكمال طلبكم الخاص رقم ({ref_number}) بنجاح. يسعدنا خدمتكم في أي طلبات قادمة.',
        "completion_title": "تم استكمال الطلب بنجاح",
        "visa_msg_office": "وقد طلب الكفيل خدمة تعديل الوضع وعمل التأشيرة عن طريق المكتب. يرجى التواصل مع الكفيل لإتمام الإجراءات.",
        "visa_msg_sponsor": "لقد قمت بطلب خدمة تعديل الوضع والتأشيرة عن طريق المكتب. سيقوم المكتب بالتواصل معكم قريباً لفتح الهوية الرقمية وإتمام الطلب.",
        "contract_attached": "تم إرفاق صورة من العقد النهائي (محاكاة).",
        "full_amount_paid": "المبلغ المدفوع كاملاً.",
        "view_request": "عرض الطلب",
        "replace_action": "استبدال",
        "return_action": "إرجاع",
        "worker_action_title": "تم {action_text} العاملة",
        "worker_action_msg": "تم تأكيد عملية {action_text} العاملة {maid_name}.",
        "refund_policy_msg": " سيتم إرجاع المبلغ المتبقي (إن وجد) حسب سياسة الاسترداد.",
        "choose_new_maid": " يرجى اختيار عاملة جديدة لاستكمال الفترة.",
        "action_request_title": "طلب {action_text}",
        "action_request_msg": "قام الكفيل {sponsor_name} بعملية {action_text} للعاملة {maid_name}.",
        "booking_status_update_title": "تحديث حالة الحجز: {status}",
        "booking_status_update_msg": "أصبحت حالة حجزك للعاملة {maid_name} الآن: {status}.",
        "status_update_header": "تحديث حالة الحجز",
        "current_status": "الحالة الحالية: <strong>{status}</strong>",
        "view_booking": "عرض الحجز",
        "booking_cancelled_title": "تم إلغاء الحجز",
        "booking_cancelled_msg": "قام {sponsor_name} بإلغاء حجز العاملة {maid_name}.",
        "new_review_title": "تقييم جديد",
        "new_review_msg": "لقد تلقيت تقييم {rating} نجوم من {sponsor_name}.",
        "rating_label": "التقييم: <strong>{rating}/5</strong>",
        "comment_label": 'التعليق: "{comment}"',
        "view_dashboard": "عرض لوحة التحكم",
    },
    "en": {
        "status_map": {
            "RESERVED": "Reserved (3 hours)",
            "CONFIRMED_TRIAL": "Confirmed (Under Trial)",
            "PROCESSED_FOR_VISA": "Visa Processing",
            "COMPLETED": "Completed",
            "CANCELLED": "Cancelled",
            "RETURNED": "Returned",
            "REPLACED": "Replaced",
            "EXPIRED": "Expired",
        },
        "new_booking_title": "New Booking Request",
        "new_booking_message": "A new booking request for {maid_name} has been received from sponsor {sponsor_name}.",
        "action_required": "Action Required: {title}",
        "view_details": "View Booking Details",
        "booking_sent_title": "Booking Request Sent",
        "booking_sent_message": "Your booking request for {maid_name} has been sent successfully.",
        "office_review_wait": "We will notify you once the office reviews your request.",
        "view_my_bookings": "View My Bookings",
        "completion_message": 'Thank you for using "Saahil" platform. We would like to inform you that your request number ({ref_number}) has been completed successfully. We are happy to serve you in any future requests.',
        "completion_title": "Request Completed Successfully",
        "visa_msg_office": "The sponsor has requested status adjustment and visa services through the office. Please contact the sponsor to complete the procedures.",
        "visa_msg_sponsor": "You have requested status adjustment and visa services through the office. The office will contact you soon to open the digital ID and complete the request.",
        "contract_attached": "A copy of the final contract is attached (simulated).",
        "full_amount_paid": "Full amount paid.",
        "view_request": "View Request",
        "replace_action": "Replacement",
        "return_action": "Return",
        "worker_action_title": "Worker {action_text}",
        "worker_action_msg": "The {action_text} process for {maid_name} has been confirmed.",
        "refund_policy_msg": " The remaining balance (if any) will be returned according to the refund policy.",
        "choose_new_maid": " Please choose a new worker to complete the period.",
        "action_request_title": "{action_text} Request",
        "action_request_msg": "Sponsor {sponsor_name} has processed a {action_text} for {maid_name}.",
        "booking_status_update_title": "Booking Status Update: {status}",
        "booking_status_update_msg": "Your booking status for {maid_name} is now: {status}.",
        "status_update_header": "Booking Status Update",
        "current_status": "Current Status: <strong>{status}</strong>",
        "view_booking": "View Booking",
        "booking_cancelled_title": "Booking Cancelled",
        "booking_cancelled_msg": "{sponsor_name} has cancelled the booking for {maid_name}.",
        "new_review_title": "New Review",
        "new_review_msg": "You have received a {rating}-star rating from {sponsor_name}.",
        "rating_label": "Rating: <strong>{rating}/5</strong>",
        "comment_label": 'Comment: "{comment}"',
        "view_dashboard": "View Dashboard",
    },
    "ur": {
        "status_map": {
            "RESERVED": "محفوظ (3 گھنٹے)",
            "CONFIRMED_TRIAL": "تصدیق شدہ (ٹرائل کے تحت)",
            "PROCESSED_FOR_VISA": "ویزہ پروسیسنگ کے تحت",
            "COMPLETED": "مکمل",
            "CANCELLED": "منسوخ",
            "RETURNED": "واپس کیا گیا",
            "REPLACED": "تبدیل کیا گیا",
            "EXPIRED": "منقضی",
        },
        "new_booking_title": "بکنگ کی نئی درخواست",
        "new_booking_message": "کفیل {sponsor_name} کی طرف سے کارکن {maid_name} کے لیے بکنگ کی نئی درخواست موصول ہوئی ہے۔",
        "action_required": "کارروائی درکار ہے: {title}",
        "view_details": "بکنگ کی تفصیلات دیکھیں",
        "booking_sent_title": "بکنگ کی درخواست بھیج دی گئی ہے",
        "booking_sent_message": "کارکن {maid_name} کے لیے آپ کی بکنگ کی درخواست کامیابی کے ساتھ بھیج دی گئی ہے۔",
        "office_review_wait": "دفتر کی جانب سے آپ کی درخواست کا جائزہ لینے کے بعد ہم آپ کو مطلع کریں گے۔",
        "view_my_bookings": "میری بکنگ دیکھیں",
        "completion_message": '"سہیل" پلیٹ فارم استعمال کرنے کا شکریہ۔ ہم آپ کو مطلع کرنا چاہتے ہیں کہ آپ کی درخواست نمبر ({ref_number}) کامیابی کے ساتھ مکمل ہو گئی ہے۔ ہمیں مستقبل میں کسی بھی درخواست میں آپ کی خدمت کرنے پر خوشی ہوگی۔',
        "completion_title": "درخواست کامیابی کے ساتھ مکمل ہوگئی",
        "visa_msg_office": "کفیل نے دفتر کے ذریعے اسٹیٹس ایڈجسٹمنٹ اور ویزا سروسز کی درخواست کی ہے۔ براہ کرم طریقہ کار کو مکمل کرنے کے لیے کفیل سے رابطہ کریں۔",
        "visa_msg_sponsor": "آپ نے دفتر کے ذریعے اسٹیٹس ایڈجسٹمنٹ اور ویزا سروسز کی درخواست کی ہے۔ دفتر جلد ہی آپ سے ڈیجیٹل آئی ڈی کھولنے اور درخواست مکمل کرنے کے لیے رابطہ کرے گا۔",
        "contract_attached": "حتمی معاہدے کی ایک کاپی منسلک ہے (ساختہ)۔",
        "full_amount_paid": "پوری رقم ادا کر دی گئی۔",
        "view_request": "درخواست دیکھیں",
        "replace_action": "تبدیلی",
        "return_action": "واپسی",
        "worker_action_title": "کارکن کو {action_text} کر دیا گیا ہے",
        "worker_action_msg": "{maid_name} کے لیے {action_text} کے عمل کی تصدیق ہو گئی ہے۔",
        "refund_policy_msg": " باقی رقم (اگر کوئی ہو) ریفنڈ پالیسی کے مطابق واپس کر دی جائے گی۔",
        "choose_new_maid": " برائے مہربانی مدت مکمل کرنے کے لیے ایک نئے کارکن کا انتخاب کریں۔",
        "action_request_title": "{action_text} کی درخواست",
        "action_request_msg": "کفیل {sponsor_name} نے {maid_name} کے لیے {action_text} پر کارروائی کی ہے۔",
        "booking_status_update_title": "بکنگ کی صورتحال کی تازہ کاری: {status}",
        "booking_status_update_msg": "{maid_name} کے لیے آپ کی بکنگ کی صورتحال اب ہے: {status}۔",
        "status_update_header": "بکنگ کی صورتحال کی تازہ کاری",
        "current_status": "موجودہ حالت: <strong>{status}</strong>",
        "view_booking": "بکنگ دیکھیں",
        "booking_cancelled_title": "بکنگ منسوخ کر دی گئی",
        "booking_cancelled_msg": "{sponsor_name} نے {maid_name} کے لیے بکنگ منسوخ کر دی ہے۔",
        "new_review_title": "نیا تبصرہ",
        "new_review_msg": "آپ کو {sponsor_name} کی طرف سے {rating} ستاروں کی درجہ بندی موصول ہوئی ہے۔",
        "rating_label": "درجہ بندی: <strong>{rating}/5</strong>",
        "comment_label": 'تبصرہ: "{comment}"',
        "view_dashboard": "ڈیش بورڈ دیکھیں",
    },
}


def get_text(key, lang="ar", **kwargs):
    """Retrieve translated text."""
    lang_translations = TRANSLATIONS.get(lang, TRANSLATIONS["ar"])
    text = lang_translations.get(key, key)
    if isinstance(text, str):
        return text.format(**kwargs)
    return text


# Helper to track status changes
@receiver(pre_save, sender=Booking)
def track_booking_status_change(sender, instance, **kwargs):
    if instance.pk:
        try:
            old_instance = Booking.objects.get(pk=instance.pk)
            instance._old_status = old_instance.status
        except Booking.DoesNotExist:
            instance._old_status = None
    else:
        instance._old_status = None


@receiver(post_save, sender=Booking)
def booking_notification(sender, instance, created, **kwargs):
    # Determine Frontend URL
    frontend_url = getattr(settings, "FRONTEND_URL", "http://localhost:3000")

    # Helper for status translation
    def get_status_display(status_code, lang="ar"):
        status_map = get_text("status_map", lang)
        return status_map.get(status_code, status_code)

    # 1. New Booking Notification
    if created:
        # Notify Office
        office_user = instance.maid.office
        office_lang = getattr(office_user, "preferred_language", "ar")

        sponsor_name = f"{instance.sponsor.first_name} {instance.sponsor.last_name}"
        if (
            hasattr(instance.sponsor, "sponsor_profile")
            and instance.sponsor.sponsor_profile.full_name
        ):
            sponsor_name = instance.sponsor.sponsor_profile.full_name

        title_office = get_text("new_booking_title", office_lang)
        message_office = get_text(
            "new_booking_message",
            office_lang,
            maid_name=instance.maid.full_name,
            sponsor_name=sponsor_name,
        )
        link_office = f"/dashboard/office/bookings"

        Notification.objects.create(
            recipient=office_user,
            title=title_office,
            message=message_office,
            link=link_office,
        )

        if office_user.email:
            subject_office = get_text(
                "action_required", office_lang, title=title_office
            )
            view_details_text = get_text("view_details", office_lang)
            status_display_office = get_status_display(instance.status, office_lang)

            html_content_office = f"""
                <div dir="{"rtl" if office_lang in ["ar", "ur"] else "ltr"}" style="text-align: {"right" if office_lang in ["ar", "ur"] else "left"};">
                    <h2>{title_office}</h2>
                    <p>{message_office}</p>
                    <p>{"الحالة" if office_lang == "ar" else "Status" if office_lang == "en" else "صورتحال"}: <strong>{status_display_office}</strong></p>
                    <p><a href="{frontend_url}{link_office}">{view_details_text}</a></p>
                </div>
            """
            send_notification_email(
                to_email=office_user.email,
                subject=subject_office,
                html_content=html_content_office,
            )

        # Notify Sponsor
        sponsor_user = instance.sponsor
        sponsor_lang = getattr(sponsor_user, "preferred_language", "ar")

        should_notify_sponsor = True
        if (
            hasattr(sponsor_user, "sponsor_profile")
            and not sponsor_user.sponsor_profile.notifications_enabled
        ):
            should_notify_sponsor = False

        if should_notify_sponsor:
            title_sponsor = get_text("booking_sent_title", sponsor_lang)
            message_sponsor = get_text(
                "booking_sent_message", sponsor_lang, maid_name=instance.maid.full_name
            )
            link_sponsor = f"/dashboard/sponsor/bookings"

            Notification.objects.create(
                recipient=sponsor_user,
                title=title_sponsor,
                message=message_sponsor,
                link=link_sponsor,
            )

            if sponsor_user.email:
                office_review_wait = get_text("office_review_wait", sponsor_lang)
                view_my_bookings_text = get_text("view_my_bookings", sponsor_lang)

                send_notification_email(
                    to_email=sponsor_user.email,
                    subject=title_sponsor,
                    html_content=f"""
                        <div dir="{"rtl" if sponsor_lang in ["ar", "ur"] else "ltr"}" style="text-align: {"right" if sponsor_lang in ["ar", "ur"] else "left"};">
                            <h2>{title_sponsor}</h2>
                            <p>{message_sponsor}</p>
                            <p>{office_review_wait}</p>
                            <p><a href="{frontend_url}{link_sponsor}">{view_my_bookings_text}</a></p>
                        </div>
                    """,
                )

    # 2. Status Change Notification
    elif (
        instance.pk
        and hasattr(instance, "_old_status")
        and instance._old_status != instance.status
    ):
        new_status = instance.status
        old_status = instance._old_status

        # -- COMPLETED STATUS NOTIFICATION --
        if new_status == Booking.Status.COMPLETED:
            # Message for both parties
            # Note: Assuming maid ID or booking ID as reference.
            # User text: "رقم ( الرقم المرجعي للعاملة)"
            ref_number = instance.maid.id

            # Notify Sponsor
            sponsor_user = instance.sponsor
            sponsor_lang = getattr(sponsor_user, "preferred_language", "ar")

            completion_message_sponsor = get_text(
                "completion_message", sponsor_lang, ref_number=ref_number
            )
            title_completion_sponsor = get_text("completion_title", sponsor_lang)

            should_notify_sponsor = True
            if (
                hasattr(sponsor_user, "sponsor_profile")
                and not sponsor_user.sponsor_profile.notifications_enabled
            ):
                should_notify_sponsor = False

            # Customize message if visa processing requested
            visa_msg_sponsor = ""
            if instance.visa_processing_requested:
                visa_msg_sponsor = get_text("visa_msg_sponsor", sponsor_lang)

            if should_notify_sponsor:
                Notification.objects.create(
                    recipient=sponsor_user,
                    title=title_completion_sponsor,
                    message=f"{completion_message_sponsor} {visa_msg_sponsor}",
                    link=f"/dashboard/sponsor/bookings",
                )
                if sponsor_user.email:
                    contract_text = get_text("contract_attached", sponsor_lang)
                    paid_text = get_text("full_amount_paid", sponsor_lang)
                    view_request_text = get_text("view_request", sponsor_lang)

                    send_notification_email(
                        to_email=sponsor_user.email,
                        subject=title_completion_sponsor,
                        html_content=f"""
                            <div dir="{"rtl" if sponsor_lang in ["ar", "ur"] else "ltr"}" style="text-align: {"right" if sponsor_lang in ["ar", "ur"] else "left"};">
                                <h2>{title_completion_sponsor}</h2>
                                <p>{completion_message_sponsor}</p>
                                <p>{visa_msg_sponsor}</p>
                                <p>{contract_text}</p>
                                <p>{paid_text}</p>
                                <p><a href="{frontend_url}/dashboard/sponsor/bookings">{view_request_text}</a></p>
                            </div>
                        """,
                    )

            # Notify Office
            office_user = instance.maid.office
            office_lang = getattr(office_user, "preferred_language", "ar")

            completion_message_office = get_text(
                "completion_message", office_lang, ref_number=ref_number
            )
            title_completion_office = get_text("completion_title", office_lang)

            visa_msg_office = ""
            if instance.visa_processing_requested:
                visa_msg_office = get_text("visa_msg_office", office_lang)

            Notification.objects.create(
                recipient=office_user,
                title=title_completion_office,
                message=f"{completion_message_office} {visa_msg_office}",
                link=f"/dashboard/office/bookings",
            )
            if office_user.email:
                view_request_text = get_text("view_request", office_lang)
                send_notification_email(
                    to_email=office_user.email,
                    subject=title_completion_office,
                    html_content=f"""
                        <div dir="{"rtl" if office_lang in ["ar", "ur"] else "ltr"}" style="text-align: {"right" if office_lang in ["ar", "ur"] else "left"};">
                            <h2>{title_completion_office}</h2>
                            <p>{completion_message_office}</p>
                            <p><strong>{visa_msg_office}</strong></p>
                            <p><a href="{frontend_url}/dashboard/office/bookings">{view_request_text}</a></p>
                        </div>
                    """,
                )

            # Skip generic status update if completed, since we sent a specific one?
            # Or send generic + specific?
            # The prompt implies adding a final notification, which likely replaces the generic "Status Update" for this specific case.
            return

        # -- RETURNED / REPLACED NOTIFICATIONS --
        if new_status in [Booking.Status.RETURNED, Booking.Status.REPLACED]:
            is_replaced = new_status == Booking.Status.REPLACED

            sponsor_user = instance.sponsor
            sponsor_lang = getattr(sponsor_user, "preferred_language", "ar")

            action_text_sponsor = get_text(
                "replace_action" if is_replaced else "return_action", sponsor_lang
            )

            # Notify Sponsor
            if (
                hasattr(sponsor_user, "sponsor_profile")
                and sponsor_user.sponsor_profile.notifications_enabled
            ):
                title = get_text(
                    "worker_action_title", sponsor_lang, action_text=action_text_sponsor
                )
                msg = get_text(
                    "worker_action_msg",
                    sponsor_lang,
                    action_text=action_text_sponsor,
                    maid_name=instance.maid.full_name,
                )

                if not is_replaced:
                    msg += get_text("refund_policy_msg", sponsor_lang)
                else:
                    msg += get_text("choose_new_maid", sponsor_lang)

                Notification.objects.create(
                    recipient=sponsor_user,
                    title=title,
                    message=msg,
                    link="/dashboard/sponsor/bookings",
                )

                if sponsor_user.email:
                    view_bookings_text = get_text("view_my_bookings", sponsor_lang)
                    send_notification_email(
                        to_email=sponsor_user.email,
                        subject=title,
                        html_content=f"""
                            <div dir="{"rtl" if sponsor_lang in ["ar", "ur"] else "ltr"}" style="text-align: {"right" if sponsor_lang in ["ar", "ur"] else "left"};">
                                <h2>{title}</h2>
                                <p>{msg}</p>
                                <p><a href="{frontend_url}/dashboard/sponsor/bookings">{view_bookings_text}</a></p>
                            </div>
                        """,
                    )

            # Notify Office
            office_user = instance.maid.office
            office_lang = getattr(office_user, "preferred_language", "ar")

            action_text_office = get_text(
                "replace_action" if is_replaced else "return_action", office_lang
            )

            sponsor_name = f"{instance.sponsor.first_name} {instance.sponsor.last_name}"
            if (
                hasattr(instance.sponsor, "sponsor_profile")
                and instance.sponsor.sponsor_profile.full_name
            ):
                sponsor_name = instance.sponsor.sponsor_profile.full_name

            title_office = get_text(
                "action_request_title", office_lang, action_text=action_text_office
            )
            msg_office = get_text(
                "action_request_msg",
                office_lang,
                sponsor_name=sponsor_name,
                action_text=action_text_office,
                maid_name=instance.maid.full_name,
            )

            Notification.objects.create(
                recipient=office_user,
                title=title_office,
                message=msg_office,
                link="/dashboard/office/bookings",
            )

            return

        sponsor_user = instance.sponsor
        sponsor_lang = getattr(sponsor_user, "preferred_language", "ar")

        status_display = get_status_display(instance.status, sponsor_lang)

        should_notify_sponsor = True
        if (
            hasattr(sponsor_user, "sponsor_profile")
            and not sponsor_user.sponsor_profile.notifications_enabled
        ):
            should_notify_sponsor = False

        if should_notify_sponsor:
            title_status = get_text(
                "booking_status_update_title", sponsor_lang, status=status_display
            )
            message_status = get_text(
                "booking_status_update_msg",
                sponsor_lang,
                maid_name=instance.maid.full_name,
                status=status_display,
            )
            link_status = f"/dashboard/sponsor/bookings"

            Notification.objects.create(
                recipient=sponsor_user,
                title=title_status,
                message=message_status,
                link=link_status,
            )

            if sponsor_user.email:
                status_update_header = get_text("status_update_header", sponsor_lang)
                current_status_text = get_text(
                    "current_status", sponsor_lang, status=status_display
                )
                view_booking_text = get_text("view_booking", sponsor_lang)

                send_notification_email(
                    to_email=sponsor_user.email,
                    subject=title_status,
                    html_content=f"""
                        <div dir="{"rtl" if sponsor_lang in ["ar", "ur"] else "ltr"}" style="text-align: {"right" if sponsor_lang in ["ar", "ur"] else "left"};">
                            <h2>{status_update_header}</h2>
                            <p>{message_status}</p>
                            <p>{current_status_text}</p>
                            <p><a href="{frontend_url}{link_status}">{view_booking_text}</a></p>
                        </div>
                    """,
                )

        # Notify Office if cancelled
        if new_status == Booking.Status.CANCELLED:
            office_user = instance.maid.office
            office_lang = getattr(office_user, "preferred_language", "ar")

            sponsor_name = f"{instance.sponsor.first_name} {instance.sponsor.last_name}"
            if (
                hasattr(instance.sponsor, "sponsor_profile")
                and instance.sponsor.sponsor_profile.full_name
            ):
                sponsor_name = instance.sponsor.sponsor_profile.full_name

            title_cancel = get_text("booking_cancelled_title", office_lang)
            msg_cancel = get_text(
                "booking_cancelled_msg",
                office_lang,
                sponsor_name=sponsor_name,
                maid_name=instance.maid.full_name,
            )

            Notification.objects.create(
                recipient=office_user,
                title=title_cancel,
                message=msg_cancel,
                link=f"/dashboard/office/bookings",
            )
            if office_user.email:
                send_notification_email(
                    to_email=office_user.email,
                    subject=title_cancel,
                    html_content=f"""
                        <div dir="{"rtl" if office_lang in ["ar", "ur"] else "ltr"}" style="text-align: {"right" if office_lang in ["ar", "ur"] else "left"};">
                            <p>{msg_cancel}</p>
                        </div>
                    """,
                )


@receiver(post_save, sender=Review)
def review_notification(sender, instance, created, **kwargs):
    # Determine Frontend URL
    frontend_url = getattr(settings, "FRONTEND_URL", "http://localhost:3000")

    if created:
        # Notify Office about new review
        office_user = instance.office
        office_lang = getattr(office_user, "preferred_language", "ar")

        sponsor_name = f"{instance.sponsor.first_name} {instance.sponsor.last_name}"
        if (
            hasattr(instance.sponsor, "sponsor_profile")
            and instance.sponsor.sponsor_profile.full_name
        ):
            sponsor_name = instance.sponsor.sponsor_profile.full_name

        title_review = get_text("new_review_title", office_lang)
        message_review = get_text(
            "new_review_msg",
            office_lang,
            rating=instance.rating,
            sponsor_name=sponsor_name,
        )
        link_review = f"/dashboard/office"

        Notification.objects.create(
            recipient=office_user,
            title=title_review,
            message=message_review,
            link=link_review,
        )

        if office_user.email:
            rating_text = get_text("rating_label", office_lang, rating=instance.rating)
            comment_text = get_text(
                "comment_label", office_lang, comment=instance.comment
            )
            view_dashboard_text = get_text("view_dashboard", office_lang)

            send_notification_email(
                to_email=office_user.email,
                subject=title_review,
                html_content=f"""
                    <div dir="{"rtl" if office_lang in ["ar", "ur"] else "ltr"}" style="text-align: {"right" if office_lang in ["ar", "ur"] else "left"};">
                        <h2>{title_review}</h2>
                        <p>{message_review}</p>
                        <p>{rating_text}</p>
                        <p>{comment_text}</p>
                        <p><a href="{frontend_url}{link_review}">{view_dashboard_text}</a></p>
                    </div>
                """,
            )
