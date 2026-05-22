from django.urls import path
from .views import (
    RegisterView,
    LoginView,
    LogoutView,
    UserDetailView,
    OfficeProfileView,
    SponsorProfileView,
    VerifyEmailView,
    OfficeVerificationRequestView,
    CreateSuperuserView,
    DeleteAccountView,
)
from .password_reset import ForgotPasswordView, ResetPasswordView

app_name = "users"

urlpatterns = [
    path("register/", RegisterView.as_view(), name="register"),
    path("login/", LoginView.as_view(), name="login"),
    path("logout/", LogoutView.as_view(), name="logout"),
    path("profile/", UserDetailView.as_view(), name="profile"),
    path("office-profile/", OfficeProfileView.as_view(), name="office-profile"),
    path(
        "office-profile/request-verification/",
        OfficeVerificationRequestView.as_view(),
        name="office-verification-request",
    ),
    path("sponsor-profile/", SponsorProfileView.as_view(), name="sponsor-profile"),
    path("delete-account/", DeleteAccountView.as_view(), name="delete-account"),
    path("forgot-password/", ForgotPasswordView.as_view(), name="forgot-password"),
    path("reset-password/", ResetPasswordView.as_view(), name="reset-password"),
    path("verify-email/", VerifyEmailView.as_view(), name="verify-email"),
    path("create-superuser/", CreateSuperuserView.as_view(), name="create-superuser"),
]
