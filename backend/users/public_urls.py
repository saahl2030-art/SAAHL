from django.urls import path
from .views import PublicOfficeProfileView

urlpatterns = [
    path(
        "<int:user_id>/",
        PublicOfficeProfileView.as_view(),
        name="public-office-profile",
    ),
]
