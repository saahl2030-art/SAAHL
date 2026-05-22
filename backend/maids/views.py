from rest_framework import viewsets, status
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.db.models import Count, Q, Max
from .models import Maid, MaidPhoto, MaidFavorite
from .serializers import MaidSerializer, MaidListSerializer, MaidPhotoSerializer


from rest_framework.pagination import PageNumberPagination


class StandardResultsSetPagination(PageNumberPagination):
    page_size = 10
    page_size_query_param = "page_size"
    max_page_size = 100


class MaidViewSet(viewsets.ModelViewSet):
    """
    ViewSet for managing maids
    Provides CRUD operations for maids
    """

    permission_classes = [IsAuthenticated]
    queryset = Maid.objects.all()
    pagination_class = StandardResultsSetPagination

    def get_serializer_class(self):
        if self.action in ["list", "search", "ai_search"]:
            return MaidListSerializer
        return MaidSerializer

    def get_queryset(self):
        """Filter maids based on user role"""
        user = self.request.user

        # Office users can only see their own maids
        if user.role == "OFFICE":
            return Maid.objects.filter(office=user).prefetch_related(
                "photos", "experiences"
            )

        # Sponsors can see all available maids
        elif user.role == "SPONSOR":
            return Maid.objects.filter(
                status=Maid.Status.AVAILABLE,
                office__office_profile__is_verified=True,
            ).prefetch_related("photos", "experiences")

        # Admins can see all maids
        return Maid.objects.all().prefetch_related("photos", "experiences")

    def perform_create(self, serializer):
        """Set the office to the current user when creating a maid"""
        serializer.save(office=self.request.user)

    def update(self, request, *args, **kwargs):
        """Override update to handle file uploads"""
        partial = kwargs.pop("partial", False)
        instance = self.get_object()
        serializer = self.get_serializer(instance, data=request.data, partial=partial)
        serializer.is_valid(raise_exception=True)
        self.perform_update(serializer)

        if getattr(instance, "_prefetched_objects_cache", None):
            # If 'prefetch_related' has been applied to a queryset, we need to
            # forcibly invalidate the prefetch cache on the instance.
            instance._prefetched_objects_cache = {}

        return Response(serializer.data)

    def perform_update(self, serializer):
        """Handle file uploads during update"""
        serializer.save()

    @action(detail=False, methods=["get"])
    def statistics(self, request):
        """Get statistics for the office dashboard"""
        user = request.user

        if user.role != "OFFICE":
            return Response(
                {"error": "Only office users can access statistics"},
                status=status.HTTP_403_FORBIDDEN,
            )

        maids = Maid.objects.filter(office=user)

        stats = {
            "active_maids": maids.filter(status=Maid.Status.AVAILABLE).count(),
            "booked_maids": maids.filter(status=Maid.Status.BOOKED).count(),
            "contracted_maids": maids.filter(status=Maid.Status.CONTRACTED).count(),
            "total_maids": maids.count(),
        }

        return Response(stats)

    @action(detail=True, methods=["post"])
    def add_photo(self, request, pk=None):
        """Add a photo to a maid"""
        maid = self.get_object()

        # Check if user owns this maid
        if maid.office != request.user:
            return Response(
                {"error": "You can only add photos to your own maids"},
                status=status.HTTP_403_FORBIDDEN,
            )

        photo = request.FILES.get("photo")
        if not photo:
            return Response(
                {"error": "No photo provided"}, status=status.HTTP_400_BAD_REQUEST
            )

        # Get the next order number
        max_order = maid.photos.aggregate(Max("order"))["order__max"] or -1
        maid_photo = MaidPhoto.objects.create(
            maid=maid, photo=photo, order=max_order + 1
        )

        serializer = MaidPhotoSerializer(maid_photo, context={"request": request})
        return Response(serializer.data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["delete"], url_path="photos/(?P<photo_id>[^/.]+)")
    def delete_photo(self, request, pk=None, photo_id=None):
        """Delete a photo from a maid"""
        maid = self.get_object()

        # Check if user owns this maid
        if maid.office != request.user:
            return Response(
                {"error": "You can only delete photos from your own maids"},
                status=status.HTTP_403_FORBIDDEN,
            )

        try:
            photo = MaidPhoto.objects.get(id=photo_id, maid=maid)
            photo.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)
        except MaidPhoto.DoesNotExist:
            return Response(
                {"error": "Photo not found"}, status=status.HTTP_404_NOT_FOUND
            )

    @action(detail=True, methods=["post"])
    def toggle_favorite(self, request, pk=None):
        """Toggle favorite status for a maid"""
        maid = self.get_object()
        user = request.user

        if user.role != "SPONSOR":
            return Response(
                {"error": "Only sponsors can store favorite maids"},
                status=status.HTTP_403_FORBIDDEN,
            )

        try:
            favorite = MaidFavorite.objects.get(user=user, maid=maid)
            favorite.delete()
            return Response({"liked": False})
        except MaidFavorite.DoesNotExist:
            MaidFavorite.objects.create(user=user, maid=maid)
            return Response({"liked": True})

    @action(detail=False, methods=["get"])
    def search(self, request):
        """Search maids with filters and pagination"""
        queryset = self.get_queryset()

        # Apply filters

        # Nationality (support multiple values)
        nationalities = request.query_params.getlist("nationality")
        # Handle case where it might be passed as comma-separated string
        if not nationalities and request.query_params.get("nationality"):
            val = request.query_params.get("nationality")
            if "," in val:
                nationalities = val.split(",")
            else:
                nationalities = [val]

        if nationalities:
            queryset = queryset.filter(nationality__in=nationalities)

        # Emirate (Office Location)
        emirate = request.query_params.get("emirate")
        if emirate:
            queryset = queryset.filter(office__office_profile__emirate__iexact=emirate)

        # Office ID
        office_id = request.query_params.get("office_id")
        if office_id:
            queryset = queryset.filter(office_id=office_id)

        # Experience Range (years)
        min_experience = request.query_params.get("min_experience")
        max_experience = request.query_params.get("max_experience")

        if min_experience:
            queryset = queryset.filter(experience_years__gte=min_experience)
        if max_experience:
            queryset = queryset.filter(experience_years__lte=max_experience)

        # Age Range
        min_age = request.query_params.get("min_age")
        max_age = request.query_params.get("max_age")

        if min_age:
            queryset = queryset.filter(age__gte=min_age)
        if max_age:
            queryset = queryset.filter(age__lte=max_age)

        # Status
        status_filter = request.query_params.get("status")
        if status_filter:
            queryset = queryset.filter(status=status_filter)

        # Sorting
        sort_by = request.query_params.get("sort_by")
        if sort_by == "experience":
            queryset = queryset.order_by("-experience_years")
        elif sort_by == "recent":
            queryset = queryset.order_by("-created_at")
        else:
            # Default to relevance (or recent for now)
            queryset = queryset.order_by("-created_at")

        # Pagination
        page = self.paginate_queryset(queryset)
        if page is not None:
            serializer = self.get_serializer(page, many=True)
            return self.get_paginated_response(serializer.data)

        serializer = self.get_serializer(queryset, many=True)
        return Response(serializer.data)

    @action(detail=False, methods=["post"])
    def ai_search(self, request):
        """
        Search maids using AI interpretation of user requirements.
        Expects 'data' in body (JSON object of form fields).
        """
        import os
        import json
        import google.generativeai as genai

        data = request.data

        # Construct prompt
        prompt = f"""
        Act as a hiring consultant for domestic helpers. Analyze the following user profile and requirements:
        Family Size: {data.get('familySize')}
        Has Children: {data.get('hasChildren')}
        Children Ages: {data.get('childrenAges')}
        Home Type: {data.get('homeType')}
        Special Needs: {data.get('specialNeeds')}
        Additional Details: {data.get('additionalDetails')}
        
        Based on this, suggest filters for finding candidates.
        Return ONLY a JSON object with the following keys:
        - nationalities: list of strings (e.g. ["Philippines", "Ethiopia"]) or null if no preference implied.
        - min_age: int or null
        - max_age: int or null
        - min_experience_years: int or null (e.g. if they want experienced/expert)
        - skills: list of strings (keywords like "Cooking", "Cleaning", "Child Care", "Elderly Care")
        
        Do not include markdown formatting. Just the JSON string.
        """

        api_key = os.getenv("GEMINI_API_KEY")
        if not api_key:
            # Fallback for development if env var not set, or return error
            return Response(
                {"error": "AI Search is not configured (missing API key)"}, status=503
            )

        genai.configure(api_key=api_key)
        model = genai.GenerativeModel("gemini-2.5-flash")

        try:
            response = model.generate_content(prompt)
            result_text = response.text
            # Clean up potential markdown code blocks
            result_text = result_text.replace("```json", "").replace("```", "").strip()
            criteria = json.loads(result_text)

            # Start with base queryset
            queryset = self.get_queryset()

            # Apply Filters

            # Nationality
            if criteria.get("nationalities"):
                # Use case-insensitive matching if possible, or mapping.
                # Assuming Gemini returns standard names that match DB or DB has standard names.
                queryset = queryset.filter(nationality__in=criteria["nationalities"])

            # Age
            if criteria.get("min_age"):
                queryset = queryset.filter(age__gte=criteria["min_age"])
            if criteria.get("max_age"):
                queryset = queryset.filter(age__lte=criteria["max_age"])

            # Experience
            if criteria.get("min_experience_years"):
                queryset = queryset.filter(
                    experience_years__gte=criteria["min_experience_years"]
                )

            # Skills logic - currently simple
            # If we wanted to go deeper, we'd need complex queries for JSONField

            serializer = self.get_serializer(queryset, many=True)
            return Response({"criteria": criteria, "results": serializer.data})

        except Exception as e:
            return Response({"error": str(e)}, status=500)
