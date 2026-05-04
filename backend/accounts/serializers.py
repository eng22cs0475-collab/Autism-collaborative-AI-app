from rest_framework import serializers
from django.db import transaction
from django.contrib.auth import get_user_model
from doctors.models import DoctorProfile
from parents.models import ParentProfile
from patients.models import PatientProfile

User = get_user_model()

class UserSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, required=False)
    email = serializers.EmailField(required=False)
    full_name = serializers.CharField(required=False)

    class Meta:
        model = User
        fields = ('id', 'username', 'email', 'password', 'full_name', 'is_doctor', 'is_parent', 'is_patient')
        extra_kwargs = {
            'username': {'required': False, 'allow_blank': True},
            'email': {'required': False},
            'password': {'required': False}
        }

    def to_internal_value(self, data):
        # If username is missing but full_name is present, provide a dummy username
        # to pass DRF's built-in ModelSerializer validation.
        # It will be overwritten in the create() method anyway.
        if not data.get('username') and data.get('full_name'):
            data = data.copy()
            data['username'] = data.get('email') or 'temp_user'
        return super().to_internal_value(data)

    def create(self, validated_data):
        # Use email as username
        email = validated_data.get('email')
        full_name = validated_data.get('full_name')
        
        # Set username to email to satisfy Django's unique constraint and logic
        validated_data['username'] = email
        validated_data['full_name'] = full_name
        
        user = User.objects.create_user(**validated_data)
        return user

class DoctorRegistrationSerializer(serializers.ModelSerializer):
    user = UserSerializer()

    class Meta:
        model = DoctorProfile
        fields = ('user', 'specialization', 'employee_id', 'hospital_name', 'city')

    def create(self, validated_data):
        with transaction.atomic():
            user_data = validated_data.pop('user')
            user_data['is_doctor'] = True
            user_serializer = UserSerializer(data=user_data)
            user_serializer.is_valid(raise_exception=True)
            user = user_serializer.save()
            doctor_profile = DoctorProfile.objects.create(user=user, **validated_data)
            return doctor_profile

class ParentRegistrationSerializer(serializers.ModelSerializer):
    user = UserSerializer()

    class Meta:
        model = ParentProfile
        fields = ('user', 'child_name', 'parent_id', 'autism_stage', 'supervising_doctor', 'hospital', 'city')

    def create(self, validated_data):
        with transaction.atomic():
            user_data = validated_data.pop('user')
            user_data['is_parent'] = True
            user_serializer = UserSerializer(data=user_data)
            user_serializer.is_valid(raise_exception=True)
            user = user_serializer.save()
            parent_profile = ParentProfile.objects.create(user=user, **validated_data)
            return parent_profile

class PatientRegistrationSerializer(serializers.ModelSerializer):
    user = UserSerializer()
    supervising_doctor_id = serializers.IntegerField(required=False, allow_null=True, write_only=True)

    class Meta:
        model = PatientProfile
        fields = ('user', 'registered_parent', 'supervising_doctor', 'supervising_doctor_id', 'age', 'patient_id', 'city', 'hospital')

    def to_internal_value(self, data):
        # Inject dummy user data if missing for patient to facilitate validation
        if 'user' in data and isinstance(data['user'], dict):
            user_data = data['user'].copy()
            patient_id = data.get('patient_id')
            if patient_id:
                if not user_data.get('email'):
                    user_data['email'] = f"{patient_id}@patient.local"
                if not user_data.get('password'):
                    user_data['password'] = "temporary_password_123"
            data['user'] = user_data
        return super().to_internal_value(data)

    def create(self, validated_data):
        with transaction.atomic():
            user_data = validated_data.pop('user')
            user_data['is_patient'] = True
            
            # Patients don't have email/password anymore, so we set defaults
            patient_id = validated_data.get('patient_id')
            
            # Set unique username using patient_id to avoid conflicts
            if not user_data.get('username'):
                user_data['username'] = f"patient_{patient_id}" if patient_id else f"patient_{User.objects.make_random_password(8)}"
            
            if not user_data.get('email'):
                user_data['email'] = f"{patient_id}@patient.local" if patient_id else "temp@patient.local"
            
            # We need a password to satisfy Django's user model, even if not used for login
            if not user_data.get('password'):
                user_data['password'] = User.objects.make_random_password()

            user_serializer = UserSerializer(data=user_data)
            user_serializer.is_valid(raise_exception=True)
            user = user_serializer.save()
            
            # Pop the doctor_id from validated_data (don't save it to the model)
            supervising_doctor_id = validated_data.pop('supervising_doctor_id', None)
            
            # Try to find and set the supervising_doctor_profile ForeignKey
            if supervising_doctor_id:
                try:
                    # Link by doctor profile ID (most precise)
                    doctor_profile = DoctorProfile.objects.get(id=supervising_doctor_id)
                    validated_data['supervising_doctor_profile'] = doctor_profile
                    # Also set the name string for backward compatibility
                    validated_data['supervising_doctor'] = doctor_profile.user.full_name
                except DoctorProfile.DoesNotExist:
                    # Doctor ID not found, leave as None
                    pass
            elif validated_data.get('supervising_doctor'):
                # Fallback: if only name is provided (backward compatibility)
                supervising_doctor_name = validated_data.get('supervising_doctor')
                try:
                    doctor_user = User.objects.filter(full_name=supervising_doctor_name, is_doctor=True).first()
                    if doctor_user:
                        doctor_profile = DoctorProfile.objects.get(user=doctor_user)
                        validated_data['supervising_doctor_profile'] = doctor_profile
                except DoctorProfile.DoesNotExist:
                    pass
            
            patient_profile = PatientProfile.objects.create(user=user, **validated_data)
            return patient_profile
