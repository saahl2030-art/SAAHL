from rest_framework import serializers
from django.contrib.auth import authenticate
from .models import User, OfficeProfile, SponsorProfile
from bookings.models import Review, Booking
from maids.models import Maid
from django.db.models import Avg


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "role",
            "preferred_language",
        ]
        read_only_fields = ["id"]


class OfficeProfileSerializer(serializers.ModelSerializer):
    whatsapp_link = serializers.ReadOnlyField()
    office_name = serializers.CharField(source="user.first_name", required=False)
    email = serializers.EmailField(source="user.email", read_only=True)

    class Meta:
        model = OfficeProfile
        fields = [
            "office_name",
            "email",
            "license_doc",
            "license_number",
            "landline_number",
            "mobile_number",
            "subscription_plan",
            "logo",
            "office_features",
            "why_us",
            "what_distinguishes_us",
            "customer_commitment",
            "performance_standards",
            "emirate",
            "area",
            "street",
            "google_map_link",
            "contract_terms",
            "replacement_policy",
            "policy_text",
            "bank_account_number",
            "bank_name",
            "whatsapp_number",
            "whatsapp_link",
            "is_verified",
        ]
        read_only_fields = ["is_verified"]

    def update(self, instance, validated_data):
        # Handle User fields
        if "user" in validated_data:
            user_data = validated_data.pop("user")
            if "first_name" in user_data:
                instance.user.first_name = user_data["first_name"]
                instance.user.save()

        # Handle file fields specifically if they are present in validated_data
        # This defaults usually works but sometimes needs explicit handling
        return super().update(instance, validated_data)


class SponsorProfileSerializer(serializers.ModelSerializer):
    full_name = serializers.SerializerMethodField()

    email = serializers.EmailField(source="user.email", required=False)

    class Meta:
        model = SponsorProfile
        fields = [
            "full_name",
            "email",
            "emirate",
            "address",
            "emirates_id",
            "iban",
            "phone_number",
            "nationality",
            "profile_picture",
            "notifications_enabled",
        ]

    def get_full_name(self, obj):
        return f"{obj.user.first_name} {obj.user.last_name}".strip()

    def update(self, instance, validated_data):
        # Handle User fields if full_name is passed in request
        request = self.context.get("request")
        if request and hasattr(request, "data"):
            full_name = request.data.get("full_name")
            if full_name:
                parts = full_name.strip().split(" ", 1)
                instance.user.first_name = parts[0]
                instance.user.last_name = parts[1] if len(parts) > 1 else ""
                instance.user.save()

            email = request.data.get("email")
            if email:
                instance.user.email = email
                instance.user.save()

        return super().update(instance, validated_data)


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(
        write_only=True, required=True, style={"input_type": "password"}
    )
    password2 = serializers.CharField(
        write_only=True,
        required=True,
        style={"input_type": "password"},
        label="Confirm Password",
    )

    # Office-specific fields
    license_doc = serializers.FileField(required=False, allow_null=True)
    subscription_plan = serializers.CharField(required=False, allow_blank=True)
    policy_text = serializers.CharField(required=False, allow_blank=True)
    license_number = serializers.CharField(required=False, allow_blank=True)
    landline_number = serializers.CharField(required=False, allow_blank=True)
    mobile_number = serializers.CharField(required=False, allow_blank=True)

    # Sponsor-specific fields
    emirate = serializers.CharField(required=False, allow_blank=True)
    address = serializers.CharField(required=False, allow_blank=True)
    iban = serializers.CharField(required=False, allow_blank=True)
    phone_number = serializers.CharField(required=False, allow_blank=True)
    nationality = serializers.CharField(required=False, allow_blank=True)
    emirates_id = serializers.CharField(required=False, allow_blank=True)

    class Meta:
        model = User
        fields = [
            "username",
            "email",
            "password",
            "password2",
            "first_name",
            "last_name",
            "role",
            "license_doc",
            "subscription_plan",
            "policy_text",
            "license_number",
            "landline_number",
            "mobile_number",
            "emirate",
            "address",
            "iban",
            "phone_number",
            "nationality",
            "emirates_id",
            "preferred_language",
        ]

    def validate(self, attrs):
        if attrs["password"] != attrs["password2"]:
            raise serializers.ValidationError(
                {"password": "Password fields didn't match."}
            )
        return attrs

    def create(self, validated_data):
        # Remove password2 and profile fields
        validated_data.pop("password2")
        license_doc = validated_data.pop("license_doc", None)
        subscription_plan = validated_data.pop("subscription_plan", "BASIC")
        policy_text = validated_data.pop("policy_text", "")
        license_number = validated_data.pop("license_number", "")
        landline_number = validated_data.pop("landline_number", "")
        mobile_number = validated_data.pop("mobile_number", "")

        emirate = validated_data.pop("emirate", "")
        address = validated_data.pop("address", "")
        iban = validated_data.pop("iban", "")
        phone_number = validated_data.pop("phone_number", "")
        nationality = validated_data.pop("nationality", "")
        emirates_id = validated_data.pop("emirates_id", "")

        # Create user
        user = User.objects.create_user(**validated_data)

        # Create profile based on role
        if user.role == User.Role.OFFICE:
            OfficeProfile.objects.create(
                user=user,
                license_doc=license_doc,
                subscription_plan=subscription_plan,
                policy_text=policy_text,
                license_number=license_number,
                landline_number=landline_number,
                mobile_number=mobile_number,
            )
        elif user.role == User.Role.SPONSOR:
            SponsorProfile.objects.create(
                user=user,
                emirate=emirate,
                address=address,
                iban=iban,
                phone_number=phone_number,
                nationality=nationality,
                emirates_id=emirates_id,
            )

        return user


class LoginSerializer(serializers.Serializer):
    username = serializers.CharField()
    password = serializers.CharField(write_only=True, style={"input_type": "password"})

    def validate(self, attrs):
        username = attrs.get("username")
        password = attrs.get("password")

        if username and password:
            # Check if username is an email
            if "@" in username:
                # Authenticate using email
                try:
                    user = User.objects.get(email=username)
                    if user.check_password(password):
                        if not user.is_active:
                            raise serializers.ValidationError(
                                {"detail": "User account is disabled."}
                            )
                        attrs["user"] = user
                        return attrs
                except User.DoesNotExist:
                    pass
            else:
                # Authenticate using username (default behavior)
                user = authenticate(username=username, password=password)
                if user:
                    if not user.is_active:
                        raise serializers.ValidationError(
                            {"detail": "User account is disabled."}
                        )
                    attrs["user"] = user
                    return attrs

            # If we reach here, authentication failed
            raise serializers.ValidationError(
                {"detail": "Unable to log in with provided credentials."}
            )
        else:
            raise serializers.ValidationError(
                {"detail": 'Must include "username" and "password".'}
            )

        return attrs


class UserDetailSerializer(serializers.ModelSerializer):
    office_profile = OfficeProfileSerializer(read_only=True)
    sponsor_profile = SponsorProfileSerializer(read_only=True)

    class Meta:
        model = User
        fields = [
            "id",
            "username",
            "email",
            "first_name",
            "last_name",
            "role",
            "preferred_language",
            "office_profile",
            "sponsor_profile",
        ]


class SimpleReviewSerializer(serializers.ModelSerializer):
    sponsor_name = serializers.CharField(source="sponsor.get_full_name", read_only=True)

    class Meta:
        model = Review
        fields = ["id", "sponsor_name", "rating", "comment", "created_at"]


class PublicOfficeProfileSerializer(serializers.ModelSerializer):
    office_name = serializers.CharField(source="user.first_name", read_only=True)
    email = serializers.EmailField(source="user.email", read_only=True)
    joined_at = serializers.DateTimeField(source="user.date_joined", read_only=True)
    whatsapp_link = serializers.ReadOnlyField()
    stats = serializers.SerializerMethodField()
    reviews = serializers.SerializerMethodField()
    rating = serializers.SerializerMethodField()
    reviews_count = serializers.SerializerMethodField()
    recent_maids = serializers.SerializerMethodField()
    user_id = serializers.IntegerField(source="user.id", read_only=True)

    class Meta:
        model = OfficeProfile
        fields = [
            "user_id",
            "office_name",
            "email",
            "joined_at",
            "logo",
            "is_verified",
            "license_number",
            "office_features",
            "why_us",
            "what_distinguishes_us",
            "customer_commitment",
            "performance_standards",
            "emirate",
            "area",
            "street",
            "google_map_link",
            "landline_number",
            "mobile_number",
            "whatsapp_number",
            "whatsapp_link",
            "stats",
            "reviews",
            "rating",
            "reviews_count",
            "recent_maids",
        ]

    def get_rating(self, obj):
        aggregate = Review.objects.filter(office=obj.user).aggregate(Avg("rating"))
        return aggregate["rating__avg"] or 0

    def get_reviews_count(self, obj):
        return Review.objects.filter(office=obj.user).count()

    def get_stats(self, obj):
        user = obj.user
        total_maids = Maid.objects.filter(office=user).count()
        # Estimate active placements as maids that are booked or contracted
        active_placements = Maid.objects.filter(
            office=user, status__in=["BOOKED", "CONTRACTED"]
        ).count()
        # Calculate success rate based on completed bookings
        total_bookings = Booking.objects.filter(maid__office=user).count()
        completed_bookings = Booking.objects.filter(
            maid__office=user, status="COMPLETED"
        ).count()

        success_rate = 0
        if total_bookings > 0:
            success_rate = int((completed_bookings / total_bookings) * 100)
        else:
            # Default high success rate for display if no bookings yet
            success_rate = 98

        return {
            "totalMaids": total_maids,
            "activePlacements": active_placements,
            "successRate": success_rate,
        }

    def get_reviews(self, obj):
        reviews = Review.objects.filter(office=obj.user).order_by("-created_at")[:5]
        return SimpleReviewSerializer(reviews, many=True).data

    def get_recent_maids(self, obj):
        # We need to return a simplified maid structure
        # Since we can't import MaidListSerializer (circular import risk), we construct it manually
        maids = Maid.objects.filter(office=obj.user, status="AVAILABLE").order_by(
            "-created_at"
        )[:4]

        result = []
        for maid in maids:
            photo_url = None
            first_photo = maid.photos.order_by("order").first()
            if first_photo:
                try:
                    request = self.context.get("request")
                    if request:
                        photo_url = request.build_absolute_uri(first_photo.photo.url)
                    else:
                        photo_url = first_photo.photo.url
                except:
                    pass

            result.append(
                {
                    "id": maid.id,
                    "name": maid.full_name,
                    "nationality": maid.nationality,
                    "age": maid.age,
                    "experience": maid.experience_years
                    or 0,  # Fallback if using old field
                    "avatar": photo_url,
                    "available": maid.status == "AVAILABLE",
                }
            )
        return result
