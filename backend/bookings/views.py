from rest_framework import viewsets, status, permissions, serializers
from rest_framework.decorators import action
from rest_framework.response import Response
from django.utils import timezone
from datetime import timedelta
from .models import Booking, Review
from .serializers import BookingSerializer, ReviewSerializer
from maids.models import Maid


class BookingViewSet(viewsets.ModelViewSet):
    serializer_class = BookingSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if user.role == "SPONSOR":
            return (
                Booking.objects.filter(sponsor=user, hidden_for_sponsor=False)
                .exclude(status=Booking.Status.EXPIRED)
                .order_by("-created_at")
            )
        elif user.role == "OFFICE":
            return Booking.objects.filter(
                maid__office=user, hidden_for_office=False
            ).order_by("-created_at")
        return Booking.objects.all()

    def perform_create(self, serializer):
        # Set sponsor ensuring it's the current user
        if self.request.user.role != "SPONSOR":
            raise permissions.PermissionDenied("Only sponsors can create bookings")

        # Set expiry to 3 hours from now
        expiry = timezone.now() + timedelta(hours=3)

        # Update maid status
        maid = serializer.validated_data["maid"]
        if maid.status != Maid.Status.AVAILABLE:
            # Check if existing booking is expired
            last_booking = (
                maid.bookings.filter(status=Booking.Status.RESERVED)
                .order_by("-created_at")
                .first()
            )
            if last_booking and last_booking.reservation_expiry < timezone.now():
                last_booking.status = Booking.Status.EXPIRED
                last_booking.save()
                # Proceed with new booking
            else:
                raise serializers.ValidationError(
                    {"maid": "Maid is not available for booking"}
                )

        maid.status = Maid.Status.BOOKED
        maid.save()

        serializer.save(sponsor=self.request.user, reservation_expiry=expiry)

    @action(detail=True, methods=["post"])
    def extend_reservation(self, request, pk=None):
        booking = self.get_object()

        if booking.status != Booking.Status.RESERVED:
            return Response(
                {"error": "Cannot extend a booking that is not reserved"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        if booking.is_extended:
            return Response(
                {"error": "Booking has already been extended"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Extend by 3 hours
        booking.reservation_expiry += timedelta(hours=3)
        booking.is_extended = True
        booking.save()

        return Response(self.get_serializer(booking).data)

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        booking = self.get_object()

        if booking.status not in [Booking.Status.RESERVED]:
            return Response(
                {"error": "Cannot cancel this booking"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        booking.status = Booking.Status.CANCELLED
        booking.save()

        # Free the maid
        booking.maid.status = Maid.Status.AVAILABLE
        booking.maid.save()

        return Response(self.get_serializer(booking).data)

    @action(detail=True, methods=["post"])
    def confirm_trial(self, request, pk=None):
        """Transition from RESERVED to CONFIRMED_TRIAL (Manual override for Admin)"""
        if request.user.role != "ADMIN":
            return Response(
                {
                    "error": "Only admins can manually confirm trials. Please use the payment flow."
                },
                status=status.HTTP_403_FORBIDDEN,
            )
        booking = self.get_object()

        if booking.status != Booking.Status.RESERVED:
            return Response(
                {"error": "Booking is not reserved"}, status=status.HTTP_400_BAD_REQUEST
            )

        # Update fields from request
        delivery_method = request.data.get("delivery_method")
        delivery_address = request.data.get("delivery_address")

        if delivery_method:
            booking.delivery_method = delivery_method
        if delivery_address:
            booking.delivery_address = delivery_address

        # Theoretically verify payment here
        booking.status = Booking.Status.CONFIRMED_TRIAL
        booking.trial_start_date = timezone.now().date()
        booking.trial_end_date = timezone.now().date() + timedelta(
            days=booking.maid.trial_period_days
        )
        booking.save()

        # Maid status updates to CONTRACTED or remains BOOKED? Text says 'Contacted' in Status?
        # Let's say CONTRACTED for now as it's active
        booking.maid.status = Maid.Status.CONTRACTED
        booking.maid.save()

        return Response(self.get_serializer(booking).data)

    @action(detail=True, methods=["post"])
    def complete(self, request, pk=None):
        """Complete the booking after trial (Manual override for Admin)"""
        if request.user.role != "ADMIN":
            return Response(
                {
                    "error": "Only admins can manually complete bookings. Please use the payment flow."
                },
                status=status.HTTP_403_FORBIDDEN,
            )
        booking = self.get_object()

        if booking.status != Booking.Status.CONFIRMED_TRIAL:
            return Response(
                {"error": "Booking is not in trial"}, status=status.HTTP_400_BAD_REQUEST
            )

        booking.status = Booking.Status.COMPLETED
        booking.save()

        # Maid remains CONTRACTED or gets a new status?
        # Assuming CONTRACTED is fine or maybe PROCESSED_FOR_VISA

        return Response(self.get_serializer(booking).data)

    def destroy(self, request, *args, **kwargs):
        """Per-role delete (hide) without affecting the other party."""
        booking = self.get_object()

        allowed_statuses = [
            Booking.Status.CANCELLED,
            Booking.Status.EXPIRED,
            Booking.Status.RETURNED,
            Booking.Status.REPLACED,
        ]

        if booking.status not in allowed_statuses:
            return Response(
                {
                    "error": f"لا يمكن حذف الحجز في حالته الحالية: {booking.get_status_display()}"
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        if request.user.role == "SPONSOR":
            if booking.sponsor != request.user:
                return Response(
                    {"error": "You can only delete your own bookings"},
                    status=status.HTTP_403_FORBIDDEN,
                )
            booking.hidden_for_sponsor = True
            booking.save(update_fields=["hidden_for_sponsor", "updated_at"])

        elif request.user.role == "OFFICE":
            if booking.maid.office_id != request.user.id:
                return Response(
                    {"error": "You can only delete bookings for your own office"},
                    status=status.HTTP_403_FORBIDDEN,
                )
            booking.hidden_for_office = True
            booking.save(update_fields=["hidden_for_office", "updated_at"])

        else:
            return Response(
                {"error": "Not allowed"},
                status=status.HTTP_403_FORBIDDEN,
            )

        # If both parties hid it, we can safely physically delete it.
        if booking.hidden_for_sponsor and booking.hidden_for_office:
            booking.delete()

        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["post"])
    def refund_calculation(self, request, pk=None):
        """Calculate refund amount for a booking"""
        booking = self.get_object()

        # Simple logic: Trial deposit is non-refundable or partially refundable?
        # Requirement: "Deduct trial duration"
        # Let's assume daily rate = total_amount / (contract_duration?) or just deduct trial days * daily_rate
        # For now, we'll return a placeholder logic or 0 if trial completed

        refund_amount = 0

        # If still in trial period
        if booking.status == Booking.Status.CONFIRMED_TRIAL:
            # Maybe deduct days used
            # This logic should be refined based on business rules
            pass

        return Response({"refund_amount": refund_amount})

    @action(detail=True, methods=["post"])
    def return_booking(self, request, pk=None):
        """Sponsor requests to return the maid"""
        booking = self.get_object()

        if booking.status not in [
            Booking.Status.CONFIRMED_TRIAL,
            Booking.Status.COMPLETED,
        ]:
            return Response(
                {"error": "Cannot return booking in this status"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Handle Bank Details if provided
        return_method = request.data.get("return_method")
        if return_method == "BANK":
            bank_name = request.data.get("bank_name")
            account_holder = request.data.get("account_holder_name")
            iban = request.data.get("iban")

            # Update sponsor profile
            profile = request.user.sponsor_profile
            if bank_name:
                profile.bank_name = bank_name
            if account_holder:
                profile.account_holder_name = account_holder
            if iban:
                profile.iban = iban
            profile.save()

        booking.status = Booking.Status.RETURNED
        # Calculate refund logic here or use passed amount if admin?
        # For now set 0 or handle via admin
        booking.save()

        booking.maid.status = Maid.Status.AVAILABLE
        booking.maid.save()

        return Response(self.get_serializer(booking).data)

    @action(detail=True, methods=["post"])
    def replace_booking(self, request, pk=None):
        """Sponsor requests replacement"""
        booking = self.get_object()

        if booking.status not in [Booking.Status.CONFIRMED_TRIAL]:
            return Response(
                {"error": "Cannot replace booking not in trial"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        booking.status = Booking.Status.REPLACED
        booking.save()

        booking.maid.status = Maid.Status.AVAILABLE
        booking.maid.save()

        return Response(self.get_serializer(booking).data)

    @action(detail=True, methods=["post"])
    def request_completion(self, request, pk=None):
        """Sponsor requests completion (Visa processing choice)"""
        booking = self.get_object()
        if booking.status != Booking.Status.CONFIRMED_TRIAL:
            return Response(
                {"error": "Booking not in trial"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        visa_requested = request.data.get("visa_processing_requested", False)
        booking.visa_processing_requested = visa_requested
        booking.save()

        return Response(self.get_serializer(booking).data)

    @action(detail=True, methods=["post"])
    def submit_review(self, request, pk=None):
        """Submit a review for a completed booking"""
        booking = self.get_object()
        user = request.user

        # Only sponsors can submit reviews
        if user.role != "SPONSOR":
            return Response(
                {"error": "Only sponsors can submit reviews"},
                status=status.HTTP_403_FORBIDDEN,
            )

        # Ensure booking belongs to this sponsor
        if booking.sponsor != user:
            return Response(
                {"error": "You can only review your own bookings"},
                status=status.HTTP_403_FORBIDDEN,
            )

        # Check booking status - allow reviews for completed/contracted bookings
        allowed_statuses = [
            Booking.Status.COMPLETED,
            Booking.Status.CONFIRMED_TRIAL,
            Booking.Status.PROCESSED_FOR_VISA,
        ]
        if booking.status not in allowed_statuses:
            return Response(
                {"error": "Can only review after completing the booking process"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Check if review already exists
        if Review.objects.filter(booking=booking).exists():
            return Response(
                {"error": "You have already reviewed this booking"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Validate rating
        rating = request.data.get("rating")
        if not rating or not (1 <= int(rating) <= 5):
            return Response(
                {"error": "Rating must be between 1 and 5"},
                status=status.HTTP_400_BAD_REQUEST,
            )

        comment = request.data.get("comment", "")

        # Get office user from maid
        office = booking.maid.office

        # Create the review
        review = Review.objects.create(
            booking=booking,
            sponsor=user,
            office=office,
            rating=int(rating),
            comment=comment,
        )

        return Response(ReviewSerializer(review).data, status=status.HTTP_201_CREATED)

    @action(detail=False, methods=["get"])
    def statistics(self, request):
        """
        Get booking statistics for the current user.
        """
        user = request.user
        if user.role == "OFFICE":
            # Filter bookings where the maid belongs to this office
            bookings = Booking.objects.filter(maid__office=user)
        elif user.role == "SPONSOR":
            # Filter bookings made by this sponsor
            bookings = Booking.objects.filter(sponsor=user)
        else:
            # Admin gets all (or none, depending on policy)
            bookings = Booking.objects.all()

        stats = {}
        for status_code, _ in Booking.Status.choices:
            count = bookings.filter(status=status_code).count()
            if count > 0:
                stats[status_code] = count

        return Response(stats)
