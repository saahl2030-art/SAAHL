from rest_framework import serializers
from .models import KafalaPost


class KafalaPostSerializer(serializers.ModelSerializer):
    is_paid = serializers.SerializerMethodField()

    class Meta:
        model = KafalaPost
        fields = "__all__"
        read_only_fields = ["id", "created_at", "sponsor", "expiry_date", "is_paid"]

    def create(self, validated_data):
        request = self.context.get("request")
        if request and request.user.is_authenticated:
            validated_data["sponsor"] = request.user
        return super().create(validated_data)

    def update(self, instance, validated_data):
        # Prevent editing listing_duration_days and start_date on updates
        validated_data.pop("listing_duration_days", None)
        validated_data.pop("start_date", None)
        return super().update(instance, validated_data)

    def get_is_paid(self, obj):
        try:
            from .models import KafalaPostPayment

            return obj.payments.filter(
                status=KafalaPostPayment.Status.SUCCEEDED
            ).exists()
        except Exception:
            return False
