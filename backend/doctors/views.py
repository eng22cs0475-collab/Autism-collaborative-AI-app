from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import AllowAny
from rest_framework import generics, permissions, status
from rest_framework.parsers import MultiPartParser, FormParser, JSONParser
from django.shortcuts import get_object_or_404
from .models import DoctorProfile
from .serializers import DoctorProfileSerializer

class DoctorDataView(APIView):
    permission_classes = [AllowAny]
    authentication_classes = []
    
    def get(self, request):
        # Only show cities and doctors that are APPROVED by admin
        active_doctors = DoctorProfile.objects.filter(is_approved=True)
        
        # Get unique cities from approved doctors
        cities = list(active_doctors.values_list('city', flat=True).distinct())
        # Filter out None/empty cities
        cities = [c for c in cities if c]
        
        doctor_list = []
        for dr in active_doctors:
            doctor_list.append({
                'id': dr.user.id,
                'name': dr.user.full_name or dr.user.username,
                'city': dr.city,
                'hospital': dr.hospital_name
            })
            
        return Response({
            'cities': cities,
            'doctors': doctor_list
        })

class DoctorProfileUpdateView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def get(self, request):
        profile = get_object_or_404(DoctorProfile, user=request.user)
        serializer = DoctorProfileSerializer(profile, context={'request': request})
        return Response(serializer.data)

    def patch(self, request):
        profile = get_object_or_404(DoctorProfile, user=request.user)
        serializer = DoctorProfileSerializer(profile, data=request.data, partial=True, context={'request': request})
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
