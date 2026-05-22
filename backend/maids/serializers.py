from rest_framework import serializers
from django.db.models import Max
from .models import Maid, MaidPhoto, MaidExperience
from users.serializers import OfficeProfileSerializer


class MaidPhotoSerializer(serializers.ModelSerializer):
    """Serializer for maid photos"""

    class Meta:
        model = MaidPhoto
        fields = ["id", "photo", "order", "uploaded_at"]
        read_only_fields = ["id", "uploaded_at"]


class MaidExperienceSerializer(serializers.ModelSerializer):
    """Serializer for maid experience entries"""

    class Meta:
        model = MaidExperience
        fields = ["id", "country", "years", "order", "created_at"]
        read_only_fields = ["id", "created_at"]


class MaidSerializer(serializers.ModelSerializer):
    """Serializer for maid model"""

    photos = MaidPhotoSerializer(many=True, read_only=True)
    experiences = MaidExperienceSerializer(many=True, read_only=True)
    uploaded_photos = serializers.ListField(
        child=serializers.ImageField(), write_only=True, required=False
    )
    # Accept experience entries as JSON string or list for writing
    experience_entries = serializers.JSONField(write_only=True, required=False)
    office_details = serializers.SerializerMethodField()
    is_liked = serializers.SerializerMethodField()
    total_experience_years = serializers.SerializerMethodField()
    primary_photo = serializers.SerializerMethodField()

    class Meta:
        model = Maid
        fields = [
            "id",
            "office",
            "office_details",
            "maid_type",
            "reference_number",
            "full_name",
            "nationality",
            "religion",
            "age",
            "experience_level",
            "experience_country",
            "experience_years",
            "experiences",
            "experience_entries",
            "identity_document",
            "cv_file",
            "supervisor_name",
            "supervisor_phone",
            "skills",
            "monthly_salary",
            "office_fee",
            "trial_period_days",
            "trial_period_fee",
            "guarantee_amount",
            "vat_rate",
            "visa_price",
            "delivery_fee_same_area",
            "delivery_fee_different_area",
            "delivery_duration",
            "status",
            "video",
            "photos",
            "primary_photo",
            "uploaded_photos",
            "is_liked",
            "total_experience_years",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at", "office"]

    def get_office_details(self, obj):
        try:
            data = OfficeProfileSerializer(obj.office.office_profile).data
            # Add user_id for messaging functionality
            data["user_id"] = obj.office.id
            return data
        except:
            return None

    def get_is_liked(self, obj):
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            return obj.favorited_by.filter(user=request.user).exists()
        return False

    def get_total_experience_years(self, obj):
        """Calculate total years of experience from all experience entries"""
        total = sum(exp.years for exp in obj.experiences.all())
        return total if total > 0 else (obj.experience_years or 0)

    def get_primary_photo(self, obj):
        """Get the URL of the first photo for the maid"""
        first_photo = obj.photos.first()
        if first_photo:
            request = self.context.get("request")
            if request:
                return request.build_absolute_uri(first_photo.photo.url)
            return first_photo.photo.url
        return None

    def create(self, validated_data):
        """Create maid with photos and experiences"""
        uploaded_photos = validated_data.pop("uploaded_photos", [])
        experience_entries = validated_data.pop("experience_entries", [])
        maid = Maid.objects.create(**validated_data)

        # Create photos
        for index, photo in enumerate(uploaded_photos):
            MaidPhoto.objects.create(maid=maid, photo=photo, order=index)

        # Create experience entries
        if experience_entries:
            for index, entry in enumerate(experience_entries):
                if entry.get("country") and entry.get("years"):
                    MaidExperience.objects.create(
                        maid=maid,
                        country=entry["country"],
                        years=int(entry["years"]),
                        order=index,
                    )

        return maid

    def update(self, instance, validated_data):
        """Update maid and optionally add new photos and experiences"""
        uploaded_photos = validated_data.pop("uploaded_photos", [])
        experience_entries = validated_data.pop("experience_entries", None)

        # Update maid fields
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        # Add new photos if provided
        if uploaded_photos:
            current_max_order = (
                instance.photos.aggregate(Max("order"))["order__max"] or -1
            )
            for index, photo in enumerate(uploaded_photos):
                MaidPhoto.objects.create(
                    maid=instance, photo=photo, order=current_max_order + index + 1
                )

        # Update experience entries if provided (replace all)
        if experience_entries is not None:
            # Delete existing experiences and create new ones
            instance.experiences.all().delete()
            for index, entry in enumerate(experience_entries):
                if entry.get("country") and entry.get("years"):
                    MaidExperience.objects.create(
                        maid=instance,
                        country=entry["country"],
                        years=int(entry["years"]),
                        order=index,
                    )

        return instance


class MaidListSerializer(serializers.ModelSerializer):
    """Simplified serializer for listing maids"""

    office_name = serializers.CharField(source="office.first_name", read_only=True)
    office_user_id = serializers.IntegerField(source="office.id", read_only=True)
    photo_count = serializers.SerializerMethodField()
    primary_photo = serializers.SerializerMethodField()
    office_phone = serializers.SerializerMethodField()
    office_email = serializers.SerializerMethodField()
    experiences = MaidExperienceSerializer(many=True, read_only=True)
    is_liked = serializers.SerializerMethodField()
    total_experience_years = serializers.SerializerMethodField()

    class Meta:
        model = Maid
        fields = [
            "id",
            "maid_type",
            "reference_number",
            "full_name",
            "nationality",
            "religion",
            "age",
            "experience_level",
            "experience_country",
            "experience_years",
            "experiences",
            "status",
            "monthly_salary",
            "office_fee",
            "trial_period_days",
            "trial_period_fee",
            "guarantee_amount",
            "vat_rate",
            "visa_price",
            "delivery_fee_same_area",
            "cv_file",
            "office_name",
            "office_user_id",
            "office_phone",
            "office_email",
            "photo_count",
            "primary_photo",
            "is_liked",
            "total_experience_years",
            "delivery_duration",
            "created_at",
        ]

    def get_photo_count(self, obj):
        return obj.photos.count()

    def get_office_phone(self, obj):
        try:
            profile = obj.office.office_profile
            return (
                profile.mobile_number
                or profile.whatsapp_number
                or profile.landline_number
            )
        except:
            return ""

    def get_office_email(self, obj):
        return obj.office.email

    def get_primary_photo(self, obj):
        first_photo = obj.photos.first()
        if first_photo:
            request = self.context.get("request")
            if request:
                return request.build_absolute_uri(first_photo.photo.url)
            return first_photo.photo.url
        return None

    def get_is_liked(self, obj):
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            return obj.favorited_by.filter(user=request.user).exists()
        return False

    def get_total_experience_years(self, obj):
        """Calculate total years of experience from all experience entries"""
        total = sum(exp.years for exp in obj.experiences.all())
        return total if total > 0 else (obj.experience_years or 0)
