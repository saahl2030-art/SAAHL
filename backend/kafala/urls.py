from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import KafalaPostViewSet

router = DefaultRouter()
router.register(r"posts", KafalaPostViewSet, basename="kafala-posts")

urlpatterns = [
    path("", include(router.urls)),
]
