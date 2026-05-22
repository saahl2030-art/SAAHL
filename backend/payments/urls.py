from django.urls import path, include
from rest_framework.routers import DefaultRouter
from . import views

router = DefaultRouter()
router.register(
    r"stripe-accounts", views.StripeAccountViewSet, basename="stripe-account"
)
router.register(r"subscription", views.SubscriptionViewSet, basename="subscription")
router.register(r"payments", views.PaymentViewSet, basename="payment")
router.register(r"refunds", views.RefundRequestViewSet, basename="refund")

urlpatterns = [
    path("", include(router.urls)),
    path("webhook/stripe/", views.stripe_webhook, name="stripe-webhook"),
]
