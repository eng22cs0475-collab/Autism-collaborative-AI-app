from rest_framework import serializers
from .models import DoctorProfile

class DoctorProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = DoctorProfile
        fields = ['consultation_fee', 'specialization', 'city', 'hospital_name', 'profile_photo']
