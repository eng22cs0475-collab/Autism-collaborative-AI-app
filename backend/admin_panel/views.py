from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.permissions import IsAdminUser
from doctors.models import DoctorProfile
from parents.models import ParentProfile
from patients.models import PatientProfile
from .serializers import DoctorAdminSerializer, ParentAdminSerializer, PatientAdminSerializer

class AdminUserListView(APIView):
    permission_classes = [IsAdminUser]

    def get(self, request):
        doctors = DoctorProfile.objects.all()
        parents = ParentProfile.objects.all()
        patients = PatientProfile.objects.all()

        return Response({
            'doctors': DoctorAdminSerializer(doctors, many=True).data,
            'parents': ParentAdminSerializer(parents, many=True).data,
            'patients': PatientAdminSerializer(patients, many=True).data,
        })

class ApproveUserView(APIView):
    permission_classes = [IsAdminUser]

    def post(self, request):
        user_id = request.data.get('user_id')
        role = request.data.get('role')
        action = request.data.get('action', 'approve') # approve or reject

        try:
            if role == 'doctor':
                profile = DoctorProfile.objects.get(user_id=user_id)
            elif role == 'parent':
                profile = ParentProfile.objects.get(user_id=user_id)
            elif role == 'patient':
                profile = PatientProfile.objects.get(user_id=user_id)
            else:
                return Response({'error': 'Invalid role'}, status=status.HTTP_400_BAD_REQUEST)

            profile.is_approved = (action == 'approve')
            profile.save()
            return Response({'status': f'User {action} successful'})
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_404_NOT_FOUND)

class DeleteUserView(APIView):
    permission_classes = [IsAdminUser]

    def delete(self, request):
        user_id = request.data.get('user_id')
        role = request.data.get('role')

        if not user_id or not role:
            return Response({'error': 'User ID and role are required'}, status=status.HTTP_400_BAD_REQUEST)

        try:
            if role == 'doctor':
                profile = DoctorProfile.objects.get(user_id=user_id)
            elif role == 'parent':
                profile = ParentProfile.objects.get(user_id=user_id)
            elif role == 'patient':
                profile = PatientProfile.objects.get(user_id=user_id)
            else:
                return Response({'error': 'Invalid role'}, status=status.HTTP_400_BAD_REQUEST)

            # Delete the profile (this will cascade delete the user due to OneToOne relationship)
            user = profile.user
            profile.delete()
            user.delete()
            
            return Response({'status': 'User deleted successfully'}, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({'error': str(e)}, status=status.HTTP_404_NOT_FOUND)
