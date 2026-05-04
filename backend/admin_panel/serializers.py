from rest_framework import serializers
from django.contrib.auth import get_user_model
from doctors.models import DoctorProfile
from parents.models import ParentProfile
from patients.models import PatientProfile

User = get_user_model()

class UserDetailSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'full_name', 'date_joined')

class DoctorAdminSerializer(serializers.ModelSerializer):
    user = UserDetailSerializer()
    class Meta:
        model = DoctorProfile
        fields = '__all__'

class ParentAdminSerializer(serializers.ModelSerializer):
    user = UserDetailSerializer()
    class Meta:
        model = ParentProfile
        fields = '__all__'

class PatientAdminSerializer(serializers.ModelSerializer):
    user = UserDetailSerializer()
    class Meta:
        model = PatientProfile
        fields = '__all__'
