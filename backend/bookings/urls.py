from django.urls import path
from rest_framework.routers import DefaultRouter
from .views import BookingViewSet
from .cron import process_booking_events, cron_health_check

router = DefaultRouter()
router.register(r"", BookingViewSet, basename="booking")

urlpatterns = [
    # Cron job endpoints (to be called by external cron service)
    path("cron/process-events/", process_booking_events, name="cron-process-events"),
    path("cron/health/", cron_health_check, name="cron-health-check"),
] + router.urls
