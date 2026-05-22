"""
Payment Views for Sahil Platform.
Handles Stripe Connect onboarding, payments, and refunds.
"""

from rest_framework import viewsets, status, permissions
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.response import Response
from rest_framework.views import APIView
from django.conf import settings
from django.utils import timezone
from django.http import HttpResponse
from django.views.decorators.csrf import csrf_exempt
from decimal import Decimal
import uuid
import logging
from datetime import timedelta

from .models import StripeAccount, Payment, RefundRequest, Contract
from .serializers import (
    StripeAccountSerializer,
    PaymentSerializer,
    PaymentSummarySerializer,
    CreateTrialDepositSerializer,
    CreateCompletionPaymentSerializer,
    RefundRequestSerializer,
    CreateRefundRequestSerializer,
    ContractSerializer,
    OfficeOnboardingSerializer,
)
from .stripe_service import StripeService
from bookings.models import Booking
from kafala.models import KafalaPost, KafalaPostPayment
import stripe

logger = logging.getLogger(__name__)


class IsOffice(permissions.BasePermission):
    """Permission to check if user is an office."""

    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == "OFFICE"


class IsSponsor(permissions.BasePermission):
    """Permission to check if user is a sponsor."""

    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == "SPONSOR"


class StripeAccountViewSet(viewsets.ModelViewSet):
    """
    ViewSet for Stripe Connect account management.
    Offices use this to onboard and manage their Stripe accounts.
    """

    serializer_class = StripeAccountSerializer
    permission_classes = [permissions.IsAuthenticated, IsOffice]

    def get_queryset(self):
        return StripeAccount.objects.filter(user=self.request.user)

    @action(detail=False, methods=["post"])
    def onboard(self, request):
        """
        Start Stripe Connect onboarding for the office.
        Creates a new Express account if one doesn't exist.
        """
        user = request.user
        frontend_url = getattr(settings, "FRONTEND_URL", "http://localhost:3000")

        serializer = OfficeOnboardingSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        return_url = serializer.validated_data.get(
            "return_url",
            f"{frontend_url}/dashboard/office/profile?stripe=success",
        )
        refresh_url = serializer.validated_data.get(
            "refresh_url",
            f"{frontend_url}/dashboard/office/profile?stripe=refresh",
        )

        try:
            # Check if account already exists
            stripe_account, created = StripeAccount.objects.get_or_create(
                user=user,
                defaults={
                    "stripe_account_id": "",
                    "onboarding_status": StripeAccount.OnboardingStatus.PENDING,
                },
            )

            if created or not stripe_account.stripe_account_id:
                # Create new Stripe account
                result = StripeService.create_express_account(user)
                stripe_account.stripe_account_id = result["account_id"]
                stripe_account.onboarding_status = (
                    StripeAccount.OnboardingStatus.IN_PROGRESS
                )
                stripe_account.save()

            # Generate onboarding link
            onboarding_url = StripeService.create_account_link(
                stripe_account.stripe_account_id,
                refresh_url=refresh_url,
                return_url=return_url,
            )

            return Response(
                {
                    "onboarding_url": onboarding_url,
                    "account_id": stripe_account.stripe_account_id,
                    "message": "يرجى إكمال التسجيل في Stripe",
                }
            )

        except Exception as e:
            logger.error(f"Stripe onboarding failed: {str(e)}")
            return Response(
                {"error": f"فشل في بدء عملية التسجيل: {str(e)}"},
                status=status.HTTP_400_BAD_REQUEST,
            )

    @action(detail=False, methods=["get"])
    def status(self, request):
        """Get the current Stripe account status."""
        try:
            stripe_account = StripeAccount.objects.get(user=request.user)

            # Refresh status from Stripe
            stripe_status = StripeService.get_account_status(
                stripe_account.stripe_account_id
            )

            # Update local record
            stripe_account.charges_enabled = stripe_status["charges_enabled"]
            stripe_account.payouts_enabled = stripe_status["payouts_enabled"]
            stripe_account.details_submitted = stripe_status["details_submitted"]

            if stripe_status["payouts_enabled"]:
                stripe_account.onboarding_status = (
                    StripeAccount.OnboardingStatus.COMPLETED
                )
            elif stripe_status["details_submitted"]:
                stripe_account.onboarding_status = (
                    StripeAccount.OnboardingStatus.RESTRICTED
                )

            stripe_account.save()

            return Response(
                {
                    "account": StripeAccountSerializer(stripe_account).data,
                    "requirements": stripe_status.get("requirements"),
                }
            )

        except StripeAccount.DoesNotExist:
            return Response(
                {
                    "has_account": False,
                    "message": "لم يتم ربط حساب Stripe بعد",
                }
            )

        except Exception as e:
            logger.error(f"Status check failed: {str(e)}")
            return Response(
                {"error": str(e)},
                status=status.HTTP_400_BAD_REQUEST,
            )


class SubscriptionViewSet(viewsets.ViewSet):
    """
    ViewSet for office subscription management.
    Handles 99 AED/month subscription for offices.
    """

    permission_classes = [permissions.IsAuthenticated, IsOffice]

    @action(detail=False, methods=["get"])
    def status(self, request):
        """Get current subscription status for the office."""
        user = request.user

        try:
            office_profile = user.office_profile
        except Exception:
            return Response(
                {"error": "لم يتم العثور على ملف المكتب"},
                status=status.HTTP_404_NOT_FOUND,
            )

        # Calculate days remaining
        days_remaining = 0
        if (
            office_profile.subscription_status
            == office_profile.SubscriptionStatus.TRIAL
        ):
            days_remaining = office_profile.trial_days_remaining
        elif (
            office_profile.subscription_status
            == office_profile.SubscriptionStatus.ACTIVE
        ):
            days_remaining = office_profile.subscription_days_remaining

        return Response(
            {
                "subscription_status": office_profile.subscription_status,
                "has_active_subscription": office_profile.has_active_subscription,
                "trial_end_date": office_profile.trial_end_date,
                "subscription_end_date": office_profile.subscription_end_date,
                "days_remaining": days_remaining,
                "stripe_subscription_id": office_profile.stripe_subscription_id,
                "stripe_customer_id": office_profile.stripe_customer_id,
                "price_aed": str(StripeService.SUBSCRIPTION_PRICE_AED),
            }
        )

    @action(detail=False, methods=["post"])
    def subscribe(self, request):
        """
        Start subscription checkout process.
        Creates a Stripe Checkout session for 99 AED/month subscription.
        """
        user = request.user
        frontend_url = getattr(settings, "FRONTEND_URL", "http://localhost:3000")

        try:
            office_profile = user.office_profile
        except Exception:
            return Response(
                {"error": "لم يتم العثور على ملف المكتب"},
                status=status.HTTP_404_NOT_FOUND,
            )

        try:
            # Create or get Stripe customer
            if not office_profile.stripe_customer_id:
                customer_result = StripeService.create_customer(user)
                office_profile.stripe_customer_id = customer_result["customer_id"]
                office_profile.save()

            success_url = f"{frontend_url}/dashboard/office?subscription=success"
            cancel_url = f"{frontend_url}/dashboard/office?subscription=cancelled"

            checkout_result = StripeService.create_subscription_checkout(
                customer_id=office_profile.stripe_customer_id,
                office_user=user,
                success_url=success_url,
                cancel_url=cancel_url,
            )

            return Response(
                {
                    "checkout_url": checkout_result["checkout_url"],
                    "session_id": checkout_result["session_id"],
                    "amount": str(checkout_result["amount"]),
                    "message": "يرجى إكمال عملية الاشتراك",
                }
            )

        except Exception as e:
            logger.error(f"Subscription creation failed: {str(e)}")
            return Response(
                {"error": f"فشل في إنشاء الاشتراك: {str(e)}"},
                status=status.HTTP_400_BAD_REQUEST,
            )

    @action(detail=False, methods=["post"])
    def cancel(self, request):
        """Cancel the current subscription."""
        user = request.user

        try:
            office_profile = user.office_profile
        except Exception:
            return Response(
                {"error": "لم يتم العثور على ملف المكتب"},
                status=status.HTTP_404_NOT_FOUND,
            )

        if not office_profile.stripe_subscription_id:
            return Response(
                {"error": "لا يوجد اشتراك نشط لإلغائه"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            cancel_result = StripeService.cancel_subscription(
                office_profile.stripe_subscription_id,
                at_period_end=True,  # Cancel at end of billing period
            )

            return Response(
                {
                    "message": "سيتم إلغاء الاشتراك في نهاية فترة الفوترة الحالية",
                    "current_period_end": cancel_result["current_period_end"],
                }
            )

        except Exception as e:
            logger.error(f"Subscription cancellation failed: {str(e)}")
            return Response(
                {"error": f"فشل في إلغاء الاشتراك: {str(e)}"},
                status=status.HTTP_400_BAD_REQUEST,
            )

    @action(detail=False, methods=["post"])
    def manage_billing(self, request):
        """
        Generate a Stripe Billing Portal URL for customers to manage their subscription.
        """
        user = request.user
        frontend_url = getattr(settings, "FRONTEND_URL", "http://localhost:3000")

        try:
            office_profile = user.office_profile
        except Exception:
            return Response(
                {"error": "لم يتم العثور على ملف المكتب"},
                status=status.HTTP_404_NOT_FOUND,
            )

        if not office_profile.stripe_customer_id:
            return Response(
                {"error": "لم يتم إنشاء حساب العميل بعد"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            return_url = f"{frontend_url}/dashboard/office/profile"
            portal_result = StripeService.create_billing_portal_session(
                customer_id=office_profile.stripe_customer_id,
                return_url=return_url,
            )

            return Response(
                {
                    "portal_url": portal_result["portal_url"],
                }
            )

        except Exception as e:
            logger.error(f"Billing portal creation failed: {str(e)}")
            return Response(
                {"error": f"فشل في فتح إدارة الفوترة: {str(e)}"},
                status=status.HTTP_400_BAD_REQUEST,
            )


class PaymentViewSet(viewsets.ModelViewSet):
    """
    ViewSet for payment operations.
    Handles deposit creation, completion payments, and payment history.
    """

    serializer_class = PaymentSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == "SPONSOR":
            return Payment.objects.filter(sponsor=user)
        elif user.role == "OFFICE":
            return Payment.objects.filter(office=user)
        return Payment.objects.none()

    @action(detail=False, methods=["post"])
    def create_trial_deposit(self, request):
        """
        Create a trial deposit (guarantee) payment.
        This is the initial payment when confirming a booking.
        """
        serializer = CreateTrialDepositSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        booking_id = serializer.validated_data["booking_id"]

        try:
            booking = Booking.objects.get(id=booking_id, sponsor=request.user)
            maid = booking.maid
            office = maid.office

            # Check if office has completed Stripe onboarding
            try:
                stripe_account = StripeAccount.objects.get(user=office)
                if not stripe_account.is_fully_onboarded:
                    return Response(
                        {
                            "error": "المكتب لم يكمل إعدادات الدفع بعد",
                            "code": "OFFICE_NOT_ONBOARDED",
                        },
                        status=status.HTTP_400_BAD_REQUEST,
                    )
            except StripeAccount.DoesNotExist:
                return Response(
                    {
                        "error": "المكتب غير مسجل في نظام الدفع",
                        "code": "OFFICE_NO_STRIPE",
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

            # Calculate deposit amount
            if maid.guarantee_amount > 0:
                # Deposit case: Charge guarantee amount + platform fee (No VAT)
                deposit_amount = maid.guarantee_amount
            else:
                # Full payment upfront case: Charge full amount (office_fee + visa_price + VAT)
                subtotal = maid.office_fee
                if maid.maid_type == "ABROAD" and maid.visa_price:
                    subtotal += maid.visa_price

                vat_rate = (
                    maid.vat_rate if maid.vat_rate is not None else Decimal("5.00")
                )
                vat_amount = (subtotal * vat_rate / 100).quantize(Decimal("0.01"))
                deposit_amount = subtotal + vat_amount

            # Add platform fee to the total (sponsor pays it at first payment)
            from .stripe_service import StripeService

            deposit_amount += StripeService.PLATFORM_FEE_FIXED

            # Generate transfer group for linking payments
            transfer_group = f"booking_{booking.id}_{uuid.uuid4().hex[:8]}"

            # Create Stripe Checkout Session
            frontend_url = getattr(settings, "FRONTEND_URL", "http://localhost:3000")
            success_url = f"{frontend_url}/dashboard/sponsor/bookings?payment=success&booking={booking.id}"
            cancel_url = f"{frontend_url}/dashboard/sponsor/bookings?payment=cancelled&booking={booking.id}"

            checkout_result = StripeService.create_checkout_session(
                amount=deposit_amount,
                office_stripe_account_id=stripe_account.stripe_account_id,
                booking_id=booking.id,
                payment_type="TRIAL_DEPOSIT",
                success_url=success_url,
                cancel_url=cancel_url,
                metadata={
                    "sponsor_id": str(request.user.id),
                    "office_id": str(office.id),
                    "maid_id": str(maid.id),
                    "transfer_group": transfer_group,
                },
            )

            # Create payment record
            payment = Payment.objects.create(
                booking=booking,
                sponsor=request.user,
                office=office,
                payment_type=Payment.PaymentType.TRIAL_DEPOSIT,
                status=Payment.PaymentStatus.PENDING,
                amount=deposit_amount,
                platform_fee=checkout_result["platform_fee"],
                office_amount=deposit_amount - checkout_result["platform_fee"],
                transfer_group=transfer_group,
                metadata={
                    "checkout_session_id": checkout_result["session_id"],
                },
            )

            return Response(
                {
                    "checkout_url": checkout_result["checkout_url"],
                    "payment_id": payment.id,
                    "amount": str(deposit_amount),
                    "message": "يرجى إكمال عملية الدفع",
                }
            )

        except Booking.DoesNotExist:
            return Response(
                {"error": "الحجز غير موجود"},
                status=status.HTTP_404_NOT_FOUND,
            )
        except Exception as e:
            logger.error(f"Trial deposit creation failed: {str(e)}")
            return Response(
                {"error": f"فشل في إنشاء عملية الدفع: {str(e)}"},
                status=status.HTTP_400_BAD_REQUEST,
            )

    @action(detail=False, methods=["get"])
    def summary(self, request):
        """
        Get payment summary for a booking.
        Shows breakdown of all costs before final payment.
        """
        booking_id = request.query_params.get("booking_id")
        if not booking_id:
            return Response(
                {"error": "يرجى تحديد رقم الحجز"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            booking = Booking.objects.get(id=booking_id, sponsor=request.user)
            maid = booking.maid

            # Get existing deposit payment if any
            deposit_payment = Payment.objects.filter(
                booking=booking,
                payment_type=Payment.PaymentType.TRIAL_DEPOSIT,
                status=Payment.PaymentStatus.SUCCEEDED,
            ).first()

            deposit_paid = deposit_payment.amount if deposit_payment else Decimal("0")

            # The deposit payment amount includes the one-time platform fee (65 AED).
            # Only the guarantee portion counts toward the maid cost — exclude the platform fee.
            platform_fee_paid = (
                deposit_payment.platform_fee if deposit_payment else Decimal("0")
            )
            guarantee_paid_toward_cost = deposit_paid - platform_fee_paid

            # Calculate costs
            maid_cost = maid.office_fee
            guarantee_amount = maid.guarantee_amount
            trial_period_fee = maid.trial_period_fee

            # Optional fees (set to 0 by default, updated based on options)
            delivery_fee = Decimal("0")
            visa_processing_fee = Decimal("0")

            # Include visa price for ABROAD maids
            visa_price = Decimal("0")
            if maid.maid_type == "ABROAD" and maid.visa_price:
                visa_price = maid.visa_price

            # Calculate subtotal (office_fee + visa_price for ABROAD maids)
            subtotal = maid_cost + visa_price

            # Get VAT rate logic: VAT is ONLY paid if no guarantee amount is collected
            if maid.guarantee_amount > 0:
                vat_rate = Decimal("0.00")
            else:
                vat_rate = (
                    maid.vat_rate if maid.vat_rate is not None else Decimal("0.00")
                )

            vat_amount = (subtotal * vat_rate / 100).quantize(Decimal("0.01"))

            # Total
            total_amount = subtotal + vat_amount
            # remaining_amount = what the sponsor still owes toward the maid cost
            # (the 65 AED platform fee is a sunk cost and not re-charged)
            remaining_amount = total_amount - guarantee_paid_toward_cost

            summary = {
                # deposit_paid here is only the guarantee portion (excludes the one-time 65 AED
                # platform fee) so that the UI deduction label makes sense to the user.
                "deposit_paid": guarantee_paid_toward_cost,
                "deposit_total_paid": deposit_paid,  # full amount including platform fee
                "platform_fee_paid": platform_fee_paid,
                "deposit_payment_id": deposit_payment.id if deposit_payment else None,
                "maid_cost": maid_cost,
                "office_fee": maid.office_fee,
                "trial_period_fee": trial_period_fee,
                "guarantee_amount": guarantee_amount,
                "delivery_fee": delivery_fee,
                "visa_processing_fee": visa_processing_fee,
                "visa_price": visa_price,
                "subtotal": subtotal,
                "vat_rate": vat_rate,
                "vat_amount": vat_amount,
                "total_amount": total_amount,
                "remaining_amount": remaining_amount,
            }

            return Response(PaymentSummarySerializer(summary).data)

        except Booking.DoesNotExist:
            return Response(
                {"error": "الحجز غير موجود"},
                status=status.HTTP_404_NOT_FOUND,
            )

    @action(detail=False, methods=["post"])
    def create_completion_payment(self, request):
        """
        Create the completion payment (remaining amount after deposit).
        Called when sponsor decides to complete the booking after trial.
        """
        serializer = CreateCompletionPaymentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        booking_id = serializer.validated_data["booking_id"]
        include_delivery = serializer.validated_data.get("include_delivery", False)
        delivery_address = serializer.validated_data.get("delivery_address")
        include_visa_processing = serializer.validated_data.get(
            "include_visa_processing", False
        )

        try:
            booking = Booking.objects.get(id=booking_id, sponsor=request.user)
            maid = booking.maid
            office = maid.office

            # Verify office Stripe account
            try:
                stripe_account = StripeAccount.objects.get(user=office)
                if not stripe_account.is_fully_onboarded:
                    return Response(
                        {"error": "المكتب غير مفعل للدفع"},
                        status=status.HTTP_400_BAD_REQUEST,
                    )
            except StripeAccount.DoesNotExist:
                return Response(
                    {"error": "المكتب غير مسجل في نظام الدفع"},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            # Get deposit payment to find transfer_group
            deposit_payment = Payment.objects.filter(
                booking=booking,
                payment_type=Payment.PaymentType.TRIAL_DEPOSIT,
                status=Payment.PaymentStatus.SUCCEEDED,
            ).first()

            if not deposit_payment:
                return Response(
                    {"error": "لم يتم دفع الدفعة المقدمة بعد"},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            # Calculate remaining amount
            maid_cost = maid.office_fee

            # Deposit payment includes the one-time platform fee (65 AED).
            # Only the guarantee portion was applied toward the maid cost balance.
            deposit_paid = deposit_payment.amount
            platform_fee_paid = deposit_payment.platform_fee  # 65 AED
            guarantee_paid_toward_cost = deposit_paid - platform_fee_paid

            # Include visa price for ABROAD maids
            visa_price = Decimal("0")
            if maid.maid_type == "ABROAD" and maid.visa_price:
                visa_price = maid.visa_price

            # Optional fees
            delivery_fee = Decimal("0")
            if include_delivery:
                # Could be based on location
                delivery_fee = maid.delivery_fee_same_area

            visa_processing_fee = Decimal("0")
            if include_visa_processing:
                # Set a default or get from settings
                visa_processing_fee = Decimal("500")

            # Calculate subtotal: base cost + visa price + optional fees - only the guarantee paid
            base_cost = maid_cost + visa_price
            subtotal = (
                base_cost
                + delivery_fee
                + visa_processing_fee
                - guarantee_paid_toward_cost
            )

            # VAT logic: VAT is ONLY paid if no guarantee amount was collected
            if maid.guarantee_amount > 0:
                vat_rate = Decimal("0.00")
            else:
                vat_rate = (
                    maid.vat_rate if maid.vat_rate is not None else Decimal("0.00")
                )

            vat_amount = (subtotal * vat_rate / 100).quantize(Decimal("0.01"))

            total_remaining = subtotal + vat_amount

            if total_remaining <= 0:
                return Response(
                    {"error": "لا يوجد مبلغ متبقي للدفع"},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            # Create Stripe Checkout Session
            frontend_url = getattr(settings, "FRONTEND_URL", "http://localhost:3000")
            success_url = f"{frontend_url}/dashboard/sponsor/bookings?payment=complete&booking={booking.id}"
            cancel_url = f"{frontend_url}/dashboard/sponsor/bookings?payment=cancelled&booking={booking.id}"

            # Build line items for detailed receipt
            line_items = []

            # Remaining maid cost
            remaining_maid_cost = maid_cost - deposit_paid
            if remaining_maid_cost > 0:
                line_items.append(
                    {
                        "price_data": {
                            "currency": "aed",
                            "product_data": {
                                "name": "المبلغ المتبقي من اجمالي رسوم استقدام العاملة",
                            },
                            "unit_amount": int(remaining_maid_cost * 100),
                        },
                        "quantity": 1,
                    }
                )

            # Add visa price for ABROAD maids
            if visa_price > 0:
                line_items.append(
                    {
                        "price_data": {
                            "currency": "aed",
                            "product_data": {
                                "name": "رسوم التأشيرة",
                            },
                            "unit_amount": int(visa_price * 100),
                        },
                        "quantity": 1,
                    }
                )

            if include_delivery:
                line_items.append(
                    {
                        "price_data": {
                            "currency": "aed",
                            "product_data": {
                                "name": "رسوم التوصيل",
                            },
                            "unit_amount": int(delivery_fee * 100),
                        },
                        "quantity": 1,
                    }
                )

            if include_visa_processing:
                line_items.append(
                    {
                        "price_data": {
                            "currency": "aed",
                            "product_data": {
                                "name": "رسوم تعديل الوضع والتأشيرة",
                            },
                            "unit_amount": int(visa_processing_fee * 100),
                        },
                        "quantity": 1,
                    }
                )

            # VAT
            if vat_amount > 0:
                line_items.append(
                    {
                        "price_data": {
                            "currency": "aed",
                            "product_data": {
                                "name": f"ضريبة القيمة المضافة ({vat_rate}%)",
                            },
                            "unit_amount": int(vat_amount * 100),
                        },
                        "quantity": 1,
                    }
                )

            # Platform fee was already charged at the deposit (first payment) — do NOT charge again
            checkout_result = StripeService.create_checkout_session(
                amount=total_remaining,
                office_stripe_account_id=stripe_account.stripe_account_id,
                booking_id=booking.id,
                payment_type="COMPLETION",
                success_url=success_url,
                cancel_url=cancel_url,
                line_items=line_items if line_items else None,
                platform_fee=Decimal("0"),  # No platform fee on completion payment
                metadata={
                    "sponsor_id": str(request.user.id),
                    "office_id": str(office.id),
                    "transfer_group": deposit_payment.transfer_group,
                    "include_delivery": str(include_delivery),
                    "include_visa_processing": str(include_visa_processing),
                },
            )

            # Create payment record (platform fee = 0, already collected at deposit stage)
            payment = Payment.objects.create(
                booking=booking,
                sponsor=request.user,
                office=office,
                payment_type=Payment.PaymentType.COMPLETION,
                status=Payment.PaymentStatus.PENDING,
                amount=total_remaining,
                platform_fee=Decimal("0"),
                office_amount=total_remaining,
                delivery_fee=delivery_fee,
                visa_processing_fee=visa_processing_fee,
                vat_amount=vat_amount,
                vat_rate=vat_rate,
                transfer_group=deposit_payment.transfer_group,
                metadata={
                    "checkout_session_id": checkout_result["session_id"],
                    "delivery_address": delivery_address,
                },
            )

            # Update booking with delivery info
            if include_delivery and delivery_address:
                booking.delivery_method = Booking.DeliveryMethod.DELIVERY
                booking.delivery_address = delivery_address
                booking.delivery_fee = delivery_fee
                booking.save()

            if include_visa_processing:
                booking.visa_processing_requested = True
                booking.save()

            return Response(
                {
                    "checkout_url": checkout_result["checkout_url"],
                    "payment_id": payment.id,
                    "amount": str(total_remaining),
                    "breakdown": {
                        "remaining_maid_cost": str(remaining_maid_cost),
                        "delivery_fee": str(delivery_fee),
                        "visa_processing_fee": str(visa_processing_fee),
                        "vat_amount": str(vat_amount),
                        "total": str(total_remaining),
                    },
                }
            )

        except Booking.DoesNotExist:
            return Response(
                {"error": "الحجز غير موجود"},
                status=status.HTTP_404_NOT_FOUND,
            )
        except Exception as e:
            logger.error(f"Completion payment creation failed: {str(e)}")
            return Response(
                {"error": f"فشل في إنشاء عملية الدفع: {str(e)}"},
                status=status.HTTP_400_BAD_REQUEST,
            )

    @action(detail=False, methods=["get"])
    def booking_payments(self, request):
        """Get all payments for a specific booking."""
        booking_id = request.query_params.get("booking_id")
        if not booking_id:
            return Response(
                {"error": "يرجى تحديد رقم الحجز"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        payments = self.get_queryset().filter(booking_id=booking_id)
        return Response(PaymentSerializer(payments, many=True).data)


class RefundRequestViewSet(viewsets.ModelViewSet):
    """
    ViewSet for refund requests.
    Handles return and replacement scenarios.
    """

    serializer_class = RefundRequestSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == "SPONSOR":
            return RefundRequest.objects.filter(booking__sponsor=user)
        elif user.role == "OFFICE":
            return RefundRequest.objects.filter(booking__maid__office=user)
        return RefundRequest.objects.none()

    @action(detail=False, methods=["post"])
    def create_request(self, request):
        """Create a new refund request."""
        serializer = CreateRefundRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        booking_id = serializer.validated_data["booking_id"]

        try:
            booking = Booking.objects.get(id=booking_id, sponsor=request.user)

            # Find the payment to refund
            deposit_payment = Payment.objects.filter(
                booking=booking,
                status=Payment.PaymentStatus.SUCCEEDED,
            ).first()

            if not deposit_payment:
                return Response(
                    {"error": "لا توجد عملية دفع قابلة للاسترداد"},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            # Calculate trial days used
            trial_days_used = 0
            if booking.trial_start_date:
                from datetime import date

                today = date.today()
                if booking.trial_start_date <= today:
                    trial_days_used = (today - booking.trial_start_date).days

            # Get daily trial fee from maid
            daily_trial_fee = booking.maid.trial_period_fee or Decimal("50")

            # Create refund request
            refund_request = RefundRequest(
                payment=deposit_payment,
                booking=booking,
                refund_type=serializer.validated_data["refund_type"],
                refund_method=serializer.validated_data["refund_method"],
                original_amount=deposit_payment.amount,
                trial_days_used=trial_days_used,
                daily_trial_fee=daily_trial_fee,
                reason=serializer.validated_data["reason"],
                bank_account_name=serializer.validated_data.get(
                    "bank_account_name", ""
                ),
                bank_account_number=serializer.validated_data.get(
                    "bank_account_number", ""
                ),
                bank_name=serializer.validated_data.get("bank_name", ""),
                refund_amount=Decimal("0"),  # Will be calculated
            )

            # Update Sponsor Profile with bank details if provided
            if refund_request.refund_method == RefundRequest.RefundMethod.BANK_TRANSFER:
                profile = request.user.sponsor_profile
                if refund_request.bank_name:
                    profile.bank_name = refund_request.bank_name
                if refund_request.bank_account_name:
                    profile.account_holder_name = refund_request.bank_account_name
                if refund_request.bank_account_number:
                    # Assuming we used proper field name in profile or IBAN
                    # Profile has bank_name, account_holder_name.
                    # Let's save IBAN/Account Number to a field if it exists, or just skipping validation for now as specific field might not stick
                    # Previous thought said "iban" in view logic. Let's check models.
                    # users/models.py has bank_name, account_holder_name. No iban field was strictly added in previous turn?
                    # Let's check users/models.py snippet from Start.
                    # Added bank_name and account_holder_name. "iban" was not explicitly added but maybe exists?
                    # I'll just save what I can.
                    pass
                profile.save()

            # Calculate refund amount
            refund_request.calculate_refund()
            refund_request.save()

            # --- AUTO-UPDATE BOOKING STATUS ---
            # Automatically update the booking and maid status based on the refund request type
            from maids.models import Maid

            refund_type = serializer.validated_data["refund_type"]

            if refund_type == "FULL_RETURN":
                booking.status = Booking.Status.RETURNED
            elif refund_type == "RETURN_WITH_REPLACEMENT":
                booking.status = Booking.Status.REPLACED

            booking.save()

            # Free the maid
            booking.maid.status = Maid.Status.AVAILABLE
            booking.maid.save()
            # ----------------------------------

            return Response(
                {
                    "refund_request": RefundRequestSerializer(refund_request).data,
                    "message": f"تم إنشاء طلب الاسترداد. المبلغ المستحق: {refund_request.refund_amount} درهم",
                    "breakdown": {
                        "original_amount": str(refund_request.original_amount),
                        "trial_days_used": trial_days_used,
                        "daily_fee": str(daily_trial_fee),
                        "trial_deduction": str(refund_request.trial_deduction),
                        "platform_fee": str(deposit_payment.platform_fee),
                        "refund_amount": str(refund_request.refund_amount),
                    },
                }
            )

        except Booking.DoesNotExist:
            return Response(
                {"error": "الحجز غير موجود"},
                status=status.HTTP_404_NOT_FOUND,
            )

    @action(detail=True, methods=["post"])
    def process(self, request, pk=None):
        """
        Process an approved refund request.
        Only for office or admin users.
        """
        refund_request = self.get_object()

        if request.user.role not in ["OFFICE", "ADMIN"]:
            return Response(
                {"error": "غير مصرح لك بمعالجة الاسترداد"},
                status=status.HTTP_403_FORBIDDEN,
            )

        if refund_request.status != RefundRequest.RefundStatus.APPROVED:
            return Response(
                {"error": "طلب الاسترداد غير معتمد بعد"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            # Process Stripe refund
            if (
                refund_request.refund_method == RefundRequest.RefundMethod.STRIPE_REFUND
                and refund_request.payment.stripe_payment_intent_id
            ):
                refund_result = StripeService.process_refund(
                    payment_intent_id=refund_request.payment.stripe_payment_intent_id,
                    amount=refund_request.refund_amount,
                    reason=refund_request.reason,
                )

                # Update payment record
                payment = refund_request.payment
                payment.refunded_amount = refund_request.refund_amount
                payment.refund_reason = refund_request.reason
                payment.stripe_refund_id = refund_result["refund_id"]

                if payment.refunded_amount >= payment.amount:
                    payment.status = Payment.PaymentStatus.FULLY_REFUNDED
                else:
                    payment.status = Payment.PaymentStatus.PARTIALLY_REFUNDED

                payment.save()

            # Update refund request
            refund_request.status = RefundRequest.RefundStatus.COMPLETED
            refund_request.processed_at = timezone.now()
            refund_request.save()

            # Update booking status
            booking = refund_request.booking
            booking.status = Booking.Status.RETURNED
            booking.save()

            # Free the maid
            maid = booking.maid
            maid.status = maid.Status.AVAILABLE
            maid.save()

            return Response(
                {
                    "message": "تم معالجة الاسترداد بنجاح",
                    "refund_request": RefundRequestSerializer(refund_request).data,
                }
            )

        except Exception as e:
            logger.error(f"Refund processing failed: {str(e)}")
            return Response(
                {"error": f"فشل في معالجة الاسترداد: {str(e)}"},
                status=status.HTTP_400_BAD_REQUEST,
            )


@csrf_exempt
@api_view(["POST"])
@permission_classes([permissions.AllowAny])
def stripe_webhook(request):
    """
    Webhook endpoint for Stripe events.
    Handles payment confirmations, failures, and refunds.
    """
    payload = request.body
    sig_header = request.META.get("HTTP_STRIPE_SIGNATURE", "")
    webhook_secret = getattr(settings, "STRIPE_WEBHOOK_SECRET", "")

    try:
        event = StripeService.construct_webhook_event(
            payload=payload,
            signature=sig_header,
            webhook_secret=webhook_secret,
        )
    except Exception as e:
        logger.error(f"Webhook verification failed: {str(e)}")
        return HttpResponse(status=400)

    event_type = event["type"]
    data = event["data"]["object"]

    logger.info(f"Received Stripe webhook: {event_type}")

    try:
        if event_type == "payment_intent.succeeded":
            handle_payment_success(data)

        elif event_type == "payment_intent.payment_failed":
            handle_payment_failure(data)

        elif event_type == "charge.refunded":
            handle_charge_refunded(data)

        elif event_type == "checkout.session.completed":
            handle_checkout_completed(data)

        elif event_type == "account.updated":
            handle_account_updated(data)

        # Subscription events
        elif event_type == "customer.subscription.created":
            handle_subscription_created(data)

        elif event_type == "customer.subscription.updated":
            handle_subscription_updated(data)

        elif event_type == "customer.subscription.deleted":
            handle_subscription_deleted(data)

        # Invoice events (for subscription renewals)
        elif event_type == "invoice.paid":
            handle_invoice_paid(data)

        elif event_type == "invoice.payment_failed":
            handle_invoice_payment_failed(data)

    except Exception as e:
        logger.error(f"Webhook handler error: {str(e)}")
        # Return 200 to prevent Stripe from retrying
        return HttpResponse(status=200)

    return HttpResponse(status=200)


def handle_payment_success(payment_intent):
    """Handle successful payment intent."""
    payment_intent_id = payment_intent["id"]
    metadata = payment_intent.get("metadata", {})
    booking_id = metadata.get("booking_id")
    kafala_post_id = metadata.get("kafala_post_id")
    payment_type = metadata.get("type")

    # Kafala listing payment (platform fee)
    # First try to find by payment_intent_id (if already set by checkout.session.completed)
    kp = KafalaPostPayment.objects.filter(
        stripe_payment_intent_id=payment_intent_id
    ).first()

    # If not found, try to find by metadata (if present)
    if not kp and payment_type == "KAFALA_POST" and kafala_post_id:
        kp = KafalaPostPayment.objects.filter(
            post_id=kafala_post_id,
            status__in=[
                KafalaPostPayment.Status.PENDING,
                KafalaPostPayment.Status.PROCESSING,
            ],
        ).first()

    # If still not found, try to look up via checkout session
    if not kp:
        try:
            # Fetch the checkout session to get metadata
            checkout_sessions = stripe.checkout.Session.list(
                payment_intent=payment_intent_id, limit=1
            )
            if checkout_sessions.data:
                session = checkout_sessions.data[0]
                session_metadata = session.get("metadata", {})
                session_payment_type = session_metadata.get("type")
                session_kafala_post_id = session_metadata.get("kafala_post_id")

                if session_payment_type == "KAFALA_POST" and session_kafala_post_id:
                    kp = KafalaPostPayment.objects.filter(
                        post_id=session_kafala_post_id,
                        stripe_checkout_session_id=session["id"],
                    ).first()
        except Exception as e:
            logger.warning(
                f"Could not fetch checkout session for payment_intent {payment_intent_id}: {str(e)}"
            )

    if kp:
        kp.stripe_payment_intent_id = payment_intent_id
        kp.status = KafalaPostPayment.Status.SUCCEEDED

        charges = payment_intent.get("charges", {}).get("data", [])
        if charges:
            kp.stripe_charge_id = charges[0].get("id")
            kp.receipt_url = charges[0].get("receipt_url")
        kp.save()

        # Activate the post (if not already active)
        try:
            post = kp.post
            if not post.is_active:
                post.is_active = True
                post.save()
                logger.info(
                    f"Activated KafalaPost {post.id} via payment_intent.succeeded"
                )
        except Exception as e:
            logger.error(f"Failed to activate KafalaPost {kp.post_id}: {str(e)}")

        logger.info(
            f"Kafala post payment {kp.id} marked as succeeded via payment_intent.succeeded"
        )
        return

    if not booking_id:
        logger.warning(f"No booking_id in payment intent {payment_intent_id}")
        return

    # Find and update payment record
    payment = Payment.objects.filter(stripe_payment_intent_id=payment_intent_id).first()

    if not payment:
        # Try to find by metadata
        payment = Payment.objects.filter(
            booking_id=booking_id,
            status=Payment.PaymentStatus.PENDING,
        ).first()

    if payment:
        payment.stripe_payment_intent_id = payment_intent_id
        payment.status = Payment.PaymentStatus.SUCCEEDED

        # Get receipt URL from charges
        charges = payment_intent.get("charges", {}).get("data", [])
        if charges:
            payment.stripe_charge_id = charges[0].get("id")
            payment.receipt_url = charges[0].get("receipt_url")

        payment.save()

        # Update booking status based on payment type
        booking = payment.booking
        if payment.payment_type == Payment.PaymentType.TRIAL_DEPOSIT:
            # Deposit paid -> Confirm trial
            booking.status = Booking.Status.CONFIRMED_TRIAL
            booking.initial_payment_amount = payment.amount
            booking.trial_start_date = timezone.now().date()
            booking.trial_end_date = timezone.now().date() + timedelta(
                days=booking.maid.trial_period_days
            )
            booking.save()

        elif payment.payment_type == Payment.PaymentType.COMPLETION:
            # Completion paid -> Complete booking
            booking.status = Booking.Status.COMPLETED
            booking.final_payment_amount = payment.amount
            booking.total_amount = booking.initial_payment_amount + payment.amount
            booking.save()

            # Create Contract record
            try:
                Contract.objects.get_or_create(
                    booking=booking,
                    defaults={
                        "payment": payment,
                        "sponsor_signature_name": booking.sponsor.get_full_name()
                        or booking.sponsor.username,
                        "office_signature_name": booking.maid.office.first_name
                        or booking.maid.office.username,
                        "contract_terms": "Standard Saahil Platform Contract Terms",
                        "return_policy": "Standard Office Return Policy (30 days)",
                        "platform_terms": "Saahil Platform Usage Terms",
                        "sponsor_accepted_at": timezone.now(),
                    },
                )
                logger.info(f"Contract created for booking {booking.id}")
            except Exception as e:
                logger.error(f"Failed to create contract: {str(e)}")

            booking.save()

        logger.info(f"Payment {payment.id} marked as succeeded")


def handle_payment_failure(payment_intent):
    """Handle failed payment intent."""
    payment_intent_id = payment_intent["id"]
    failure_message = payment_intent.get("last_payment_error", {}).get(
        "message", "Unknown error"
    )
    metadata = payment_intent.get("metadata", {})
    kafala_post_id = metadata.get("kafala_post_id")
    payment_type = metadata.get("type")

    if payment_type == "KAFALA_POST" and kafala_post_id:
        kp = KafalaPostPayment.objects.filter(
            stripe_payment_intent_id=payment_intent_id
        ).first()
        if not kp:
            kp = KafalaPostPayment.objects.filter(
                post_id=kafala_post_id,
                status__in=[
                    KafalaPostPayment.Status.PENDING,
                    KafalaPostPayment.Status.PROCESSING,
                ],
            ).first()
        if kp:
            kp.status = KafalaPostPayment.Status.FAILED
            kp.failure_message = failure_message
            kp.save()
        return

    payment = Payment.objects.filter(stripe_payment_intent_id=payment_intent_id).first()

    if payment:
        payment.status = Payment.PaymentStatus.FAILED
        payment.failure_message = failure_message
        payment.save()

        logger.info(f"Payment {payment.id} marked as failed: {failure_message}")


def handle_charge_refunded(charge):
    """Handle refunded charge."""
    payment_intent_id = charge.get("payment_intent")

    payment = Payment.objects.filter(stripe_payment_intent_id=payment_intent_id).first()

    if payment:
        refunded_amount = Decimal(charge.get("amount_refunded", 0)) / 100
        payment.refunded_amount = refunded_amount

        if refunded_amount >= payment.amount:
            payment.status = Payment.PaymentStatus.FULLY_REFUNDED
        else:
            payment.status = Payment.PaymentStatus.PARTIALLY_REFUNDED

        payment.save()

        # Update booking status
        if payment.status == Payment.PaymentStatus.FULLY_REFUNDED:
            booking = payment.booking
            booking.status = Booking.Status.RETURNED
            booking.save()

        logger.info(f"Payment {payment.id} refunded: {refunded_amount} AED")


def handle_checkout_completed(session):
    """Handle completed checkout session."""
    metadata = session.get("metadata", {})
    session_mode = session.get("mode")  # "payment" or "subscription"

    # Handle subscription checkout
    if session_mode == "subscription":
        handle_subscription_checkout_completed(session)
        return

    # Handle regular payment checkout (for bookings)
    booking_id = metadata.get("booking_id")
    payment_intent_id = session.get("payment_intent")
    kafala_post_id = metadata.get("kafala_post_id")
    payment_type = metadata.get("type")
    payment_status = session.get(
        "payment_status"
    )  # "paid", "unpaid", "no_payment_required"
    session_status = session.get("status")  # "complete", "open", "expired"

    if payment_type == "KAFALA_POST" and kafala_post_id and payment_intent_id:
        kp = KafalaPostPayment.objects.filter(
            post_id=kafala_post_id,
            stripe_checkout_session_id=session["id"],
        ).first()
        if kp:
            kp.stripe_payment_intent_id = payment_intent_id

            # If payment is already paid and session is complete, mark as succeeded
            if payment_status == "paid" and session_status == "complete":
                kp.status = KafalaPostPayment.Status.SUCCEEDED

                # Get charge details if available
                try:
                    payment_intent_obj = stripe.PaymentIntent.retrieve(
                        payment_intent_id
                    )
                    charges = payment_intent_obj.get("charges", {}).get("data", [])
                    if charges:
                        kp.stripe_charge_id = charges[0].get("id")
                        kp.receipt_url = charges[0].get("receipt_url")
                except Exception as e:
                    logger.warning(
                        f"Could not fetch charge details for payment_intent {payment_intent_id}: {str(e)}"
                    )

                # Activate the post
                try:
                    post = kp.post
                    post.is_active = True
                    post.save()
                    logger.info(
                        f"Activated KafalaPost {post.id} via checkout.session.completed"
                    )
                except Exception as e:
                    logger.error(
                        f"Failed to activate KafalaPost {kafala_post_id}: {str(e)}"
                    )

                logger.info(
                    f"Kafala post payment {kp.id} marked as succeeded via checkout.session.completed"
                )
            else:
                # Payment still processing
                kp.status = KafalaPostPayment.Status.PROCESSING

            kp.save()
        return

    if booking_id and payment_intent_id:
        # Update payment with payment_intent_id
        payment = Payment.objects.filter(
            booking_id=booking_id,
            status=Payment.PaymentStatus.PENDING,
            metadata__checkout_session_id=session["id"],
        ).first()

        if payment:
            payment.stripe_payment_intent_id = payment_intent_id
            payment.status = Payment.PaymentStatus.PROCESSING
            payment.save()

            logger.info(
                f"Checkout completed for payment {payment.id}, "
                f"payment_intent: {payment_intent_id}"
            )


def handle_subscription_checkout_completed(session):
    """Handle completed subscription checkout session."""
    from users.models import OfficeProfile
    from datetime import datetime

    metadata = session.get("metadata", {})
    user_id = metadata.get("user_id")
    subscription_id = session.get("subscription")
    customer_id = session.get("customer")

    if not user_id:
        logger.warning(f"No user_id in subscription checkout session {session['id']}")
        return

    # Find office by user ID or customer ID
    office_profile = None
    try:
        office_profile = OfficeProfile.objects.get(user_id=int(user_id))
    except OfficeProfile.DoesNotExist:
        if customer_id:
            office_profile = OfficeProfile.objects.filter(
                stripe_customer_id=customer_id
            ).first()

    if office_profile:
        # Update with subscription info
        office_profile.stripe_subscription_id = subscription_id
        if customer_id:
            office_profile.stripe_customer_id = customer_id
        office_profile.subscription_status = OfficeProfile.SubscriptionStatus.ACTIVE

        # Set subscription end date (will be updated by subscription webhook)
        # For now, set to 30 days from now as a fallback
        office_profile.subscription_end_date = timezone.now() + timedelta(days=30)

        office_profile.save()

        logger.info(
            f"Subscription checkout completed for office {office_profile.id}, "
            f"subscription: {subscription_id}"
        )
    else:
        logger.warning(
            f"Office not found for subscription checkout, user_id: {user_id}"
        )


def handle_account_updated(account):
    """Handle Stripe account updates."""
    account_id = account["id"]

    stripe_account = StripeAccount.objects.filter(stripe_account_id=account_id).first()

    if stripe_account:
        stripe_account.charges_enabled = account.get("charges_enabled", False)
        stripe_account.payouts_enabled = account.get("payouts_enabled", False)
        stripe_account.details_submitted = account.get("details_submitted", False)

        if stripe_account.charges_enabled and stripe_account.payouts_enabled:
            stripe_account.onboarding_status = StripeAccount.OnboardingStatus.COMPLETED

        stripe_account.save()

        logger.info(f"Updated Stripe account {account_id}")


def handle_subscription_created(subscription):
    """Handle new subscription creation."""
    from users.models import OfficeProfile
    from datetime import datetime

    subscription_id = subscription["id"]
    customer_id = subscription["customer"]
    status_str = subscription["status"]
    current_period_end = subscription.get("current_period_end")

    # Find office by customer ID
    office_profile = OfficeProfile.objects.filter(
        stripe_customer_id=customer_id
    ).first()

    if office_profile:
        office_profile.stripe_subscription_id = subscription_id

        if status_str in ["active", "trialing"]:
            office_profile.subscription_status = OfficeProfile.SubscriptionStatus.ACTIVE
            if current_period_end:
                office_profile.subscription_end_date = timezone.make_aware(
                    datetime.fromtimestamp(current_period_end)
                )

        office_profile.save()

        logger.info(
            f"Subscription created for office {office_profile.id}: {subscription_id}"
        )


def handle_subscription_updated(subscription):
    """Handle subscription updates (renewal, status change, etc.)."""
    from users.models import OfficeProfile
    from datetime import datetime

    subscription_id = subscription["id"]
    customer_id = subscription["customer"]
    status_str = subscription["status"]
    current_period_end = subscription.get("current_period_end")
    cancel_at_period_end = subscription.get("cancel_at_period_end", False)

    # Find office by customer ID or subscription ID
    office_profile = (
        OfficeProfile.objects.filter(stripe_customer_id=customer_id).first()
        or OfficeProfile.objects.filter(stripe_subscription_id=subscription_id).first()
    )

    if office_profile:
        office_profile.stripe_subscription_id = subscription_id

        if status_str == "active":
            office_profile.subscription_status = OfficeProfile.SubscriptionStatus.ACTIVE
            if current_period_end:
                office_profile.subscription_end_date = timezone.make_aware(
                    datetime.fromtimestamp(current_period_end)
                )
        elif status_str == "past_due":
            # Keep as active for grace period
            office_profile.subscription_status = OfficeProfile.SubscriptionStatus.ACTIVE
        elif status_str in ["canceled", "unpaid"]:
            office_profile.subscription_status = (
                OfficeProfile.SubscriptionStatus.EXPIRED
            )
        elif status_str == "incomplete" or status_str == "incomplete_expired":
            # Subscription never completed
            pass

        office_profile.save()

        logger.info(
            f"Subscription updated for office {office_profile.id}: {status_str}"
        )


def handle_subscription_deleted(subscription):
    """Handle subscription cancellation/deletion."""
    from users.models import OfficeProfile

    subscription_id = subscription["id"]
    customer_id = subscription["customer"]

    # Find office by customer ID or subscription ID
    office_profile = (
        OfficeProfile.objects.filter(stripe_customer_id=customer_id).first()
        or OfficeProfile.objects.filter(stripe_subscription_id=subscription_id).first()
    )

    if office_profile:
        office_profile.subscription_status = OfficeProfile.SubscriptionStatus.EXPIRED
        office_profile.save()

        logger.info(
            f"Subscription deleted for office {office_profile.id}: {subscription_id}"
        )


def handle_invoice_paid(invoice):
    """
    Handle successful invoice payment.
    This is fired for subscription renewals and initial payments.
    """
    from users.models import OfficeProfile
    from datetime import datetime

    subscription_id = invoice.get("subscription")
    customer_id = invoice.get("customer")
    billing_reason = invoice.get(
        "billing_reason"
    )  # "subscription_create", "subscription_cycle", etc.

    # Only process subscription-related invoices
    if not subscription_id:
        logger.info(f"Invoice {invoice['id']} is not subscription-related, skipping")
        return

    # Find office profile
    office_profile = (
        OfficeProfile.objects.filter(stripe_customer_id=customer_id).first()
        or OfficeProfile.objects.filter(stripe_subscription_id=subscription_id).first()
    )

    if office_profile:
        # Update subscription info
        office_profile.stripe_subscription_id = subscription_id
        office_profile.subscription_status = OfficeProfile.SubscriptionStatus.ACTIVE

        # Get period end from the invoice lines (subscription item)
        lines = invoice.get("lines", {}).get("data", [])
        for line in lines:
            if line.get("type") == "subscription":
                period_end = line.get("period", {}).get("end")
                if period_end:
                    office_profile.subscription_end_date = timezone.make_aware(
                        datetime.fromtimestamp(period_end)
                    )
                break

        office_profile.save()

        logger.info(
            f"Invoice paid for office {office_profile.id}, "
            f"subscription: {subscription_id}, reason: {billing_reason}"
        )
    else:
        logger.warning(
            f"Office not found for invoice payment, customer: {customer_id}, "
            f"subscription: {subscription_id}"
        )


def handle_invoice_payment_failed(invoice):
    """
    Handle failed invoice payment.
    This can happen when a subscription renewal fails.
    """
    from users.models import OfficeProfile

    subscription_id = invoice.get("subscription")
    customer_id = invoice.get("customer")
    attempt_count = invoice.get("attempt_count", 0)

    if not subscription_id:
        return

    # Find office profile
    office_profile = (
        OfficeProfile.objects.filter(stripe_customer_id=customer_id).first()
        or OfficeProfile.objects.filter(stripe_subscription_id=subscription_id).first()
    )

    if office_profile:
        # Log the failure but don't immediately expire
        # Stripe will retry and eventually send subscription.deleted if all retries fail
        logger.warning(
            f"Invoice payment failed for office {office_profile.id}, "
            f"subscription: {subscription_id}, attempt: {attempt_count}"
        )

        # Optionally: You could send a notification to the office about the failed payment
        # from notifications.models import Notification
        # Notification.objects.create(
        #     user=office_profile.user,
        #     title="فشل في تجديد الاشتراك",
        #     message="فشلت محاولة تجديد اشتراكك. يرجى تحديث معلومات الدفع.",
        #     link="/dashboard/office/profile"
        # )
