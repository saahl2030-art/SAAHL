from rest_framework import serializers
from .models import Booking, Review
from maids.serializers import MaidListSerializer


class ReviewSerializer(serializers.ModelSerializer):
    sponsor_name = serializers.CharField(source="sponsor.get_full_name", read_only=True)
    office_name = serializers.CharField(
        source="office.office_profile.office_name", read_only=True
    )

    class Meta:
        model = Review
        fields = [
            "id",
            "booking",
            "sponsor",
            "sponsor_name",
            "office",
            "office_name",
            "rating",
            "comment",
            "created_at",
        ]
        read_only_fields = ["id", "sponsor", "office", "created_at"]


class BookingSerializer(serializers.ModelSerializer):
    maid_details = MaidListSerializer(source="maid", read_only=True)
    sponsor_name = serializers.CharField(source="sponsor.get_full_name", read_only=True)
    has_review = serializers.SerializerMethodField()

    class Meta:
        model = Booking
        fields = [
            "id",
            "sponsor",
            "sponsor_name",
            "maid",
            "maid_details",
            "status",
            "booking_date",
            "reservation_expiry",
            "trial_start_date",
            "trial_end_date",
            "delivery_method",
            "delivery_address",
            "delivery_fee",
            "initial_payment_amount",
            "final_payment_amount",
            "total_amount",
            "has_review",
            "visa_processing_requested",
            "refund_amount",
            "is_extended",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id",
            "sponsor",
            "booking_date",
            "created_at",
            "updated_at",
            "reservation_expiry",
            "has_review",
        ]

    def get_has_review(self, obj):
        try:
            return obj.review is not None
        except Review.DoesNotExist:
            return False
