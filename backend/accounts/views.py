from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.authtoken.models import Token
from django.contrib.auth import authenticate
from .serializers import (
    DoctorRegistrationSerializer, 
    ParentRegistrationSerializer, 
    PatientRegistrationSerializer
)
from .models import EmailOTP, User
from parents.models import ParentProfile
from doctors.models import DoctorProfile
from patients.models import PatientProfile
from rest_framework.permissions import AllowAny

class SendOTPView(APIView):
    permission_classes = [AllowAny]
    def post(self, request):
        email = request.data.get('email')
        if not email:
            return Response({"error": "Email is required"}, status=status.HTTP_400_BAD_REQUEST)
        
        # Generate 6-digit OTP
        otp = str(random.randint(100000, 999999))
        
        # Save or update OTP
        EmailOTP.objects.update_or_create(
            email=email,
            defaults={'otp': otp}
        )
        
        # Send Email
        try:
            send_mail(
                'Your AI Autism Care Verification Code',
                f'Your verification code is: {otp}\n\nThis code will be used to verify your registration.',
                settings.EMAIL_HOST_USER,
                [email],
                fail_silently=False,
            )
            return Response({"message": "OTP sent successfully"})
        except Exception as e:
            print(f"Failed to send email: {e}")
            return Response({"error": "Failed to send email. Please check your email configuration."}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class RegisterDoctorView(APIView):
    permission_classes = [AllowAny]
    def post(self, request):
        serializer = DoctorRegistrationSerializer(data=request.data)
        if serializer.is_valid():
            doctor = serializer.save()
            token, _ = Token.objects.get_or_create(user=doctor.user)
            return Response({
                "token": token.key,
                "role": "doctor",
                "email": doctor.user.email
            }, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class RegisterParentView(APIView):
    permission_classes = [AllowAny]
    def post(self, request):
        serializer = ParentRegistrationSerializer(data=request.data)
        if serializer.is_valid():
            parent = serializer.save()
            token, _ = Token.objects.get_or_create(user=parent.user)
            return Response({
                "token": token.key,
                "role": "parent",
                "email": parent.user.email
            }, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class RegisteredChildrenView(APIView):
    def get(self, request):
        parents = ParentProfile.objects.filter(is_approved=True)
        data = []
        for p in parents:
            # Get doctor details - match by name and hospital
            doctor_data = None
            if p.supervising_doctor:
                try:
                    # Try to find doctor by matching:
                    # 1. Full name matches
                    # 2. Hospital matches (to disambiguate doctors with same name)
                    doctor_profile = DoctorProfile.objects.filter(
                        user__full_name=p.supervising_doctor,
                        user__is_doctor=True,
                        hospital_name=p.hospital
                    ).first()
                    
                    if doctor_profile:
                        doctor_data = {
                            'id': doctor_profile.id,
                            'name': doctor_profile.user.full_name,
                            'employee_id': doctor_profile.employee_id
                        }
                    else:
                        # Fallback: if no hospital match, just use name (first match)
                        doctor_user = User.objects.filter(
                            full_name=p.supervising_doctor,
                            is_doctor=True
                        ).first()
                        
                        if doctor_user:
                            doctor_profile = DoctorProfile.objects.get(user=doctor_user)
                            doctor_data = {
                                'id': doctor_profile.id,
                                'name': doctor_user.full_name,
                                'employee_id': doctor_profile.employee_id
                            }
                except DoctorProfile.DoesNotExist:
                    # If no profile found, use name-only data
                    doctor_data = {
                        'id': None,
                        'name': p.supervising_doctor,
                        'employee_id': None
                    }
            
            data.append({
                "child_name": p.child_name,
                "parent_name": p.user.full_name or p.user.username,
                "parent_email": p.user.email,
                "doctor": doctor_data,
                "hospital": p.hospital,
                "city": p.city
            })
        return Response(data)

class RegisterPatientView(APIView):
    permission_classes = [AllowAny]
    def post(self, request):
        serializer = PatientRegistrationSerializer(data=request.data)
        if serializer.is_valid():
            patient = serializer.save()
            token, _ = Token.objects.get_or_create(user=patient.user)
            return Response({
                "token": token.key,
                "role": "patient",
                "email": patient.user.email
            }, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class LoginView(APIView):
    permission_classes = [AllowAny]
    def post(self, request):
        role = request.data.get('role')
        
        if role == 'patient':
            full_name = request.data.get('full_name', '').strip()
            patient_id = request.data.get('patient_id', '').strip()
            
            try:
                patient_profile = PatientProfile.objects.get(
                    patient_id__iexact=patient_id, 
                    user__full_name__iexact=full_name
                )
                user = patient_profile.user
                
                if not patient_profile.is_approved:
                    return Response({'error': 'Your account is pending admin approval.'}, status=status.HTTP_403_FORBIDDEN)
                
                token, _ = Token.objects.get_or_create(user=user)
                return Response({
                    'token': token.key,
                    'id': user.id,
                    'email': user.email,
                    'role': 'patient',
                    'username': user.username,
                    'full_name': user.full_name
                })
            except PatientProfile.DoesNotExist:
                return Response({'error': 'Invalid Name or Patient ID'}, status=status.HTTP_401_UNAUTHORIZED)

        username = request.data.get('username') or request.data.get('email')
        password = request.data.get('password')
        role = request.data.get('role')
        
        print(f"DEBUG: Login Attempt - Username: '{username}', Role: '{role}'")
        
        user = authenticate(username=username, password=password)
        print(f"DEBUG: Authenticated User: {user}")
        
        if user:
            # Check for approval based on role
            is_approved = True
            user_role = 'parent'
            
            if user.is_staff:
                user_role = 'admin'
            elif user.is_doctor:
                user_role = 'doctor'
                is_approved = getattr(user, 'doctor_profile').is_approved if hasattr(user, 'doctor_profile') else False
            elif user.is_patient:
                user_role = 'patient'
                is_approved = getattr(user, 'patient_profile').is_approved if hasattr(user, 'patient_profile') else False
            elif user.is_parent:
                user_role = 'parent'
                is_approved = getattr(user, 'parent_profile').is_approved if hasattr(user, 'parent_profile') else False

            if user_role != role and not (user.is_staff and role == 'admin'):
                 return Response({'error': f'This account is not registered as a {role}.'}, status=status.HTTP_403_FORBIDDEN)

            if not is_approved:
                return Response({'error': 'Your account is pending admin approval.'}, status=status.HTTP_403_FORBIDDEN)

            token, _ = Token.objects.get_or_create(user=user)
            
            response_data = {
                'token': token.key,
                'id': user.id,  # Add user ID to response
                'email': user.email,
                'role': user_role,
                'username': user.username,
                'full_name': user.full_name
            }
            
            if user_role == 'parent' and hasattr(user, 'parent_profile'):
                response_data['parent_id'] = user.parent_profile.parent_id
            elif user_role == 'doctor' and hasattr(user, 'doctor_profile'):
                response_data['employee_id'] = user.doctor_profile.employee_id
                
            return Response(response_data)
        return Response({'error': 'Invalid Credentials'}, status=status.HTTP_401_UNAUTHORIZED)

class ResetPasswordView(APIView):
    permission_classes = [AllowAny]
    def post(self, request):
        email = request.data.get('email')
        new_password = request.data.get('new_password')
        confirm_password = request.data.get('confirm_password')

        if not email or not new_password:
            return Response({'error': 'Email and new password are required.'}, status=status.HTTP_400_BAD_REQUEST)

        if new_password != confirm_password:
            return Response({'error': 'Passwords do not match.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            user = User.objects.get(email=email)
            # Only allow reset for doctor, parent, and admin roles as requested
            if not (user.is_doctor or user.is_parent or user.is_staff):
                return Response({'error': 'Password reset is only available for Doctors, Parents, and Admins.'}, status=status.HTTP_403_FORBIDDEN)
            
            user.set_password(new_password)
            user.save()
            return Response({'status': 'Password reset successful'})
        except User.DoesNotExist:
            return Response({'error': 'User with this email not found.'}, status=status.HTTP_404_NOT_FOUND)

class ForgotPatientIDView(APIView):
    permission_classes = [AllowAny]
    def post(self, request):
        child_name = request.data.get('child_name')
        parent_name = request.data.get('parent_name')

        if not child_name or not parent_name:
            return Response({'error': 'Child name and parent name are required.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Search for the patient profile by child name and registered parent name
            patient_profiles = PatientProfile.objects.filter(
                user__full_name__iexact=child_name,
                registered_parent__iexact=parent_name
            )

            if not patient_profiles.exists():
                return Response({'error': 'No patient found with those details.'}, status=status.HTTP_404_NOT_FOUND)

            if patient_profiles.count() > 1:
                 # If multiple matches, return the most recent one.
                 patient = patient_profiles.latest('id')
            else:
                 patient = patient_profiles.first()

            return Response({'patient_id': patient.patient_id})
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class ResetPatientIDView(APIView):
    def post(self, request):
        child_name = request.data.get('child_name')
        parent_name = request.data.get('parent_name')
        new_patient_id = request.data.get('new_patient_id')

        if not child_name or not parent_name or not new_patient_id:
            return Response({'error': 'Child name, parent name, and new patient ID are required.'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            # Check if the new patient ID is already in use
            if PatientProfile.objects.filter(patient_id=new_patient_id).exists():
                return Response({'error': 'This Patient ID is already in use.'}, status=status.HTTP_400_BAD_REQUEST)

            # Find the patient profile
            patient_profiles = PatientProfile.objects.filter(
                user__full_name__iexact=child_name,
                registered_parent__iexact=parent_name
            )

            if not patient_profiles.exists():
                return Response({'error': 'No patient found with those details.'}, status=status.HTTP_404_NOT_FOUND)

            if patient_profiles.count() > 1:
                patient = patient_profiles.latest('id')
            else:
                patient = patient_profiles.first()

            # Update the patient ID
            old_id = patient.patient_id
            patient.patient_id = new_patient_id
            patient.save()

            return Response({
                'status': 'Patient ID updated successfully',
                'old_id': old_id,
                'new_id': new_patient_id
            })
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
