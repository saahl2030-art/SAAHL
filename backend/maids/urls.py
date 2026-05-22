from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import MaidViewSet

router = DefaultRouter()
router.register(r"maids", MaidViewSet, basename="maid")

urlpatterns = [
    path("", include(router.urls)),
]
