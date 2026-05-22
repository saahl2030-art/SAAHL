"""
Stripe Connect Service for Saahil Platform.
Handles all Stripe API interactions for marketplace payments.
"""

import stripe
from django.conf import settings
from decimal import Decimal
from typing import Optional, Dict, Any
import logging

logger = logging.getLogger(__name__)

# Initialize Stripe
stripe.api_key = getattr(settings, "STRIPE_SECRET_KEY", "")


class StripeService:
    """Service class for Stripe Connect operations."""

    # Platform fee as a fixed amount in AED
    PLATFORM_FEE_FIXED = Decimal("65.00")

    # Currency (AED = UAE Dirham)
    CURRENCY = "aed"

    @classmethod
    def create_express_account(cls, office_user) -> Dict[str, Any]:
        """
        Create a Stripe Express Connect account for an office using Recipient agreement.
        Recipient agreement is required for UAE accounts to receive funds from the platform.

        Args:
            office_user: The office User model instance

        Returns:
            Dict with account_id and onboarding_url
        """
        try:
            account = stripe.Account.create(
                type="express",
                country="AE",  # UAE
                email=office_user.email,
                capabilities={
                    "transfers": {"requested": True},
                },
                tos_acceptance={
                    "service_agreement": "recipient",
                },
                business_type="company",
                metadata={
                    "platform": "Saahil",
                    "user_id": str(office_user.id),
                    "username": office_user.username,
                },
            )

            logger.info(
                f"Created Stripe Recipient account {account.id} for {office_user.username}"
            )

            return {
                "account_id": account.id,
                "account": account,
            }

        except stripe.error.StripeError as e:
            logger.error(f"Stripe account creation failed: {str(e)}")
            raise

    @classmethod
    def create_account_link(
        cls,
        account_id: str,
        refresh_url: str,
        return_url: str,
    ) -> str:
        """
        Create an onboarding link for the office to complete account setup.

        Args:
            account_id: Stripe account ID
            refresh_url: URL to redirect if link expires
            return_url: URL to redirect after completion

        Returns:
            Onboarding URL
        """
        try:
            account_link = stripe.AccountLink.create(
                account=account_id,
                refresh_url=refresh_url,
                return_url=return_url,
                type="account_onboarding",
            )

            return account_link.url

        except stripe.error.StripeError as e:
            logger.error(f"Account link creation failed: {str(e)}")
            raise

    @classmethod
    def get_account_status(cls, account_id: str) -> Dict[str, Any]:
        """
        Retrieve account status and capabilities.

        Args:
            account_id: Stripe account ID

        Returns:
            Dict with account status info
        """
        try:
            account = stripe.Account.retrieve(account_id)

            return {
                "charges_enabled": account.charges_enabled,
                "payouts_enabled": account.payouts_enabled,
                "details_submitted": account.details_submitted,
                "requirements": account.requirements,
            }

        except stripe.error.StripeError as e:
            logger.error(f"Account retrieval failed: {str(e)}")
            raise

    @classmethod
    def create_payment_intent(
        cls,
        amount: Decimal,
        office_stripe_account_id: str,
        booking_id: int,
        payment_type: str,
        transfer_group: Optional[str] = None,
        metadata: Optional[Dict] = None,
    ) -> Dict[str, Any]:
        """
        Create a PaymentIntent for Destination Charges to office.
        Platform fee is automatically deducted.

        Args:
            amount: Amount in AED
            office_stripe_account_id: Office's connected account ID
            booking_id: Booking reference
            payment_type: Type of payment (TRIAL_DEPOSIT, COMPLETION, etc.)
            transfer_group: Optional group to link related payments
            metadata: Additional metadata

        Returns:
            Dict with payment intent details
        """
        try:
            # Convert to fils (smallest currency unit for AED)
            amount_fils = int(amount * 100)

            # Calculate platform fee (fixed 65 AED)
            platform_fee = int(cls.PLATFORM_FEE_FIXED * 100)

            payment_metadata = {
                "platform": "Saahil",
                "booking_id": str(booking_id),
                "payment_type": payment_type,
            }
            if metadata:
                payment_metadata.update(metadata)

            intent_params = {
                "amount": amount_fils,
                "currency": cls.CURRENCY,
                "application_fee_amount": platform_fee,
                "metadata": payment_metadata,
                "automatic_payment_methods": {"enabled": True},
                "transfer_data": {
                    "destination": office_stripe_account_id,
                },
            }

            if transfer_group:
                intent_params["transfer_group"] = transfer_group

            payment_intent = stripe.PaymentIntent.create(**intent_params)

            logger.info(
                f"Created PaymentIntent {payment_intent.id} for booking {booking_id}"
            )

            return {
                "payment_intent_id": payment_intent.id,
                "client_secret": payment_intent.client_secret,
                "amount": amount,
                "platform_fee": Decimal(platform_fee) / 100,
                "office_amount": amount - (Decimal(platform_fee) / 100),
                "status": payment_intent.status,
            }

        except stripe.error.StripeError as e:
            logger.error(f"PaymentIntent creation failed: {str(e)}")
            raise

    @classmethod
    def create_checkout_session(
        cls,
        amount: Decimal,
        office_stripe_account_id: str,
        booking_id: int,
        payment_type: str,
        success_url: str,
        cancel_url: str,
        line_items: Optional[list] = None,
        metadata: Optional[Dict] = None,
        platform_fee: Optional[Decimal] = None,
    ) -> Dict[str, Any]:
        """
        Create a Stripe Checkout Session for secure payment.
        Recommended for PCI compliance.

        Args:
            amount: Total amount in AED
            office_stripe_account_id: Office's connected account ID
            booking_id: Booking reference
            payment_type: Type of payment
            success_url: Redirect URL on success
            cancel_url: Redirect URL on cancellation
            line_items: Optional list of line items for display
            metadata: Additional metadata

        Returns:
            Dict with checkout session details
        """
        try:
            amount_fils = int(amount * 100)
            # Use provided platform_fee or default to PLATFORM_FEE_FIXED
            fee_decimal = (
                platform_fee if platform_fee is not None else cls.PLATFORM_FEE_FIXED
            )
            platform_fee_fils = int(fee_decimal * 100)

            payment_metadata = {
                "platform": "Saahil",
                "booking_id": str(booking_id),
                "payment_type": payment_type,
            }
            if metadata:
                payment_metadata.update(metadata)

            # Default line item if not provided
            if not line_items:
                line_items = [
                    {
                        "price_data": {
                            "currency": cls.CURRENCY,
                            "product_data": {
                                "name": cls._get_payment_type_label(payment_type),
                            },
                            "unit_amount": amount_fils,
                        },
                        "quantity": 1,
                    }
                ]

            payment_intent_data: Dict[str, Any] = {
                "transfer_data": {
                    "destination": office_stripe_account_id,
                },
                "transfer_group": payment_metadata.get("transfer_group"),
                "metadata": payment_metadata,
            }
            if platform_fee_fils > 0:
                payment_intent_data["application_fee_amount"] = platform_fee_fils

            session = stripe.checkout.Session.create(
                payment_method_types=["card"],
                line_items=line_items,
                mode="payment",
                success_url=success_url,
                cancel_url=cancel_url,
                metadata=payment_metadata,
                payment_intent_data=payment_intent_data,
            )

            logger.info(
                f"Created Checkout Session {session.id} for booking {booking_id}"
            )

            return {
                "session_id": session.id,
                "checkout_url": session.url,
                "amount": amount,
                "platform_fee": fee_decimal,
            }

        except stripe.error.StripeError as e:
            logger.error(f"Checkout session creation failed: {str(e)}")
            raise

    @classmethod
    def create_platform_checkout_session(
        cls,
        amount: Decimal,
        success_url: str,
        cancel_url: str,
        line_items: Optional[list] = None,
        metadata: Optional[Dict] = None,
    ) -> Dict[str, Any]:
        """
        Create a Stripe Checkout Session where funds go to the platform (no Connect transfer).
        Used for platform fees like Kafala Transfer listing packages.
        """
        try:
            amount_fils = int(amount * 100)

            payment_metadata = {
                "platform": "Saahil",
            }
            if metadata:
                payment_metadata.update(metadata)

            # Default line item if not provided
            if not line_items:
                line_items = [
                    {
                        "price_data": {
                            "currency": cls.CURRENCY,
                            "product_data": {
                                "name": payment_metadata.get(
                                    "label", "رسوم خدمة المنصة"
                                ),
                            },
                            "unit_amount": amount_fils,
                        },
                        "quantity": 1,
                    }
                ]

            session = stripe.checkout.Session.create(
                payment_method_types=["card"],
                line_items=line_items,
                mode="payment",
                success_url=success_url,
                cancel_url=cancel_url,
                metadata=payment_metadata,
            )

            logger.info(f"Created platform Checkout Session {session.id}")

            return {
                "session_id": session.id,
                "checkout_url": session.url,
                "amount": amount,
            }

        except stripe.error.StripeError as e:
            logger.error(f"Platform checkout session creation failed: {str(e)}")
            raise

    @classmethod
    def process_refund(
        cls,
        payment_intent_id: str,
        amount: Optional[Decimal] = None,
        reason: str = "",
    ) -> Dict[str, Any]:
        """
        Process a refund (full or partial).

        Args:
            payment_intent_id: Original payment intent ID
            amount: Amount to refund (None for full refund)
            reason: Reason for refund

        Returns:
            Dict with refund details
        """
        try:
            refund_params = {
                "payment_intent": payment_intent_id,
                "reason": "requested_by_customer",
                "reverse_transfer": True,  # Pull funds back from connected account
                "refund_application_fee": True,  # Refund the platform fee too
                "metadata": {
                    "reason_text": reason,
                },
            }

            if amount:
                # Partial refund
                refund_params["amount"] = int(amount * 100)

            refund = stripe.Refund.create(**refund_params)

            logger.info(
                f"Processed refund {refund.id} for PaymentIntent {payment_intent_id}"
            )

            return {
                "refund_id": refund.id,
                "amount": Decimal(refund.amount) / 100,
                "status": refund.status,
            }

        except stripe.error.StripeError as e:
            logger.error(f"Refund processing failed: {str(e)}")
            raise

    @classmethod
    def retrieve_payment_intent(cls, payment_intent_id: str) -> Dict[str, Any]:
        """
        Retrieve payment intent details.

        Args:
            payment_intent_id: Payment intent ID

        Returns:
            Dict with payment intent details
        """
        try:
            intent = stripe.PaymentIntent.retrieve(payment_intent_id)

            return {
                "id": intent.id,
                "amount": Decimal(intent.amount) / 100,
                "status": intent.status,
                "metadata": intent.metadata,
                "charges": intent.charges.data if intent.charges else [],
            }

        except stripe.error.StripeError as e:
            logger.error(f"PaymentIntent retrieval failed: {str(e)}")
            raise

    @classmethod
    def construct_webhook_event(
        cls,
        payload: bytes,
        signature: str,
        webhook_secret: str,
    ) -> stripe.Event:
        """
        Construct and verify a webhook event.

        Args:
            payload: Raw request body
            signature: Stripe signature header
            webhook_secret: Webhook endpoint secret

        Returns:
            Verified Stripe Event
        """
        try:
            event = stripe.Webhook.construct_event(
                payload,
                signature,
                webhook_secret,
            )
            return event

        except stripe.error.SignatureVerificationError as e:
            logger.error(f"Webhook signature verification failed: {str(e)}")
            raise

    @staticmethod
    def _get_payment_type_label(payment_type: str) -> str:
        """Get Arabic label for payment type."""
        labels = {
            "TRIAL_DEPOSIT": "الدفعة المقدمة / الحجز المبدئي",
            "COMPLETION": "استكمال الدفع",
            "ADDITIONAL_SERVICES": "خدمات إضافية",
        }
        return labels.get(payment_type, "دفعة")

    # ============================================
    # OFFICE SUBSCRIPTION METHODS (99 AED/month)
    # ============================================

    # Monthly subscription price in AED
    SUBSCRIPTION_PRICE_AED = Decimal("99.00")

    @classmethod
    def create_customer(
        cls, office_user, email: Optional[str] = None
    ) -> Dict[str, Any]:
        """
        Create a Stripe Customer for an office.

        Args:
            office_user: The office User model instance
            email: Optional email override

        Returns:
            Dict with customer_id
        """
        try:
            customer = stripe.Customer.create(
                email=email or office_user.email,
                name=getattr(office_user, "office_profile", None)
                and office_user.office_profile.office_name
                or office_user.username,
                metadata={
                    "platform": "Saahil",
                    "user_id": str(office_user.id),
                    "username": office_user.username,
                    "type": "office_subscription",
                },
            )

            logger.info(
                f"Created Stripe customer {customer.id} for {office_user.username}"
            )

            return {
                "customer_id": customer.id,
                "customer": customer,
            }

        except stripe.error.StripeError as e:
            logger.error(f"Stripe customer creation failed: {str(e)}")
            raise

    @classmethod
    def create_subscription_checkout(
        cls,
        customer_id: str,
        office_user,
        success_url: str,
        cancel_url: str,
    ) -> Dict[str, Any]:
        """
        Create a Stripe Checkout Session for monthly subscription.
        Price: 99 AED/month

        Args:
            customer_id: Stripe customer ID
            office_user: The office User model instance
            success_url: URL to redirect on success
            cancel_url: URL to redirect on cancellation

        Returns:
            Dict with checkout session details
        """
        try:
            amount_fils = int(cls.SUBSCRIPTION_PRICE_AED * 100)

            session = stripe.checkout.Session.create(
                customer=customer_id,
                payment_method_types=["card"],
                line_items=[
                    {
                        "price_data": {
                            "currency": cls.CURRENCY,
                            "product_data": {
                                "name": "اشتراك منصة ساهِل الشهري",
                                "description": "اشتراك شهري للمكاتب - 99 درهم",
                            },
                            "unit_amount": amount_fils,
                            "recurring": {
                                "interval": "month",
                                "interval_count": 1,
                            },
                        },
                        "quantity": 1,
                    }
                ],
                mode="subscription",
                success_url=success_url,
                cancel_url=cancel_url,
                metadata={
                    "platform": "Saahil",
                    "user_id": str(office_user.id),
                    "type": "office_subscription",
                },
                subscription_data={
                    "metadata": {
                        "platform": "Saahil",
                        "user_id": str(office_user.id),
                        "username": office_user.username,
                    },
                },
            )

            logger.info(
                f"Created subscription checkout session {session.id} for {office_user.username}"
            )

            return {
                "session_id": session.id,
                "checkout_url": session.url,
                "amount": cls.SUBSCRIPTION_PRICE_AED,
            }

        except stripe.error.StripeError as e:
            logger.error(f"Subscription checkout creation failed: {str(e)}")
            raise

    @classmethod
    def cancel_subscription(
        cls, subscription_id: str, at_period_end: bool = True
    ) -> Dict[str, Any]:
        """
        Cancel a subscription.

        Args:
            subscription_id: Stripe subscription ID
            at_period_end: If True, cancel at end of billing period

        Returns:
            Dict with cancellation details
        """
        try:
            if at_period_end:
                subscription = stripe.Subscription.modify(
                    subscription_id,
                    cancel_at_period_end=True,
                )
            else:
                subscription = stripe.Subscription.cancel(subscription_id)

            logger.info(f"Cancelled subscription {subscription_id}")

            return {
                "subscription_id": subscription.id,
                "status": subscription.status,
                "cancel_at_period_end": subscription.cancel_at_period_end,
                "current_period_end": subscription.current_period_end,
            }

        except stripe.error.StripeError as e:
            logger.error(f"Subscription cancellation failed: {str(e)}")
            raise

    @classmethod
    def get_subscription_status(cls, subscription_id: str) -> Dict[str, Any]:
        """
        Get subscription status.

        Args:
            subscription_id: Stripe subscription ID

        Returns:
            Dict with subscription status
        """
        try:
            subscription = stripe.Subscription.retrieve(subscription_id)

            return {
                "subscription_id": subscription.id,
                "status": subscription.status,
                "current_period_start": subscription.current_period_start,
                "current_period_end": subscription.current_period_end,
                "cancel_at_period_end": subscription.cancel_at_period_end,
            }

        except stripe.error.StripeError as e:
            logger.error(f"Subscription status fetch failed: {str(e)}")
            raise

    @classmethod
    def create_billing_portal_session(
        cls,
        customer_id: str,
        return_url: str,
    ) -> Dict[str, Any]:
        """
        Create a Stripe Billing Portal session for customers to manage subscriptions.

        Args:
            customer_id: Stripe customer ID
            return_url: URL to return to after portal

        Returns:
            Dict with portal URL
        """
        try:
            session = stripe.billing_portal.Session.create(
                customer=customer_id,
                return_url=return_url,
            )

            return {
                "portal_url": session.url,
            }

        except stripe.error.StripeError as e:
            logger.error(f"Billing portal session creation failed: {str(e)}")
            raise
