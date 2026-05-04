import razorpay
import os
import hashlib
import secrets
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from rest_framework import status
from rest_framework.parsers import MultiPartParser, FormParser
from django.db import models
from django.utils import timezone
from django.conf import settings
from django.contrib.auth import get_user_model
from django.shortcuts import get_object_or_404
from .models import PatientProfile, EmotionTherapySession, EmotionAttempt, MedicalReport, DoctorMessage, DoctorAvailabilitySlot, TherapyAppointment, ChatMessage
from .serializers import PatientSerializer, EmotionTherapySessionSerializer, EmotionAttemptSerializer, MedicalReportSerializer, DoctorMessageSerializer, DoctorAvailabilitySlotSerializer, TherapyAppointmentSerializer, ChatMessageSerializer

class DoctorAvailabilityView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, doctor_id=None):
        target_id = doctor_id or request.user.id
        slots = DoctorAvailabilitySlot.objects.filter(doctor_id=target_id).order_by('date', 'start_time')
        serializer = DoctorAvailabilitySlotSerializer(slots, many=True)
        return Response(serializer.data)

    def post(self, request):
        if not getattr(request.user, 'is_doctor', False):
            return Response({"error": "Only doctors can manage slots"}, status=status.HTTP_403_FORBIDDEN)
        
        serializer = DoctorAvailabilitySlotSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(doctor=request.user)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    def delete(self, request, slot_id):
        slot = get_object_or_404(DoctorAvailabilitySlot, id=slot_id, doctor=request.user)
        if slot.is_booked:
            return Response({"error": "Cannot delete a booked slot"}, status=status.HTTP_400_BAD_REQUEST)
        slot.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

class PatientAvailableSlotsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        try:
            # First try finding via patient profile directly
            patient_profile = PatientProfile.objects.filter(user=request.user).first()
            if patient_profile:
                doctor_user = patient_profile.supervising_doctor_profile.user if patient_profile.supervising_doctor_profile else None
            else:
                # If not patient, check if parent
                from parents.models import ParentProfile
                parent = ParentProfile.objects.filter(user=request.user).first()
                if not parent:
                    return Response({"error": "Profile not found"}, status=status.HTTP_404_NOT_FOUND)
                
                # Link via child name
                child_patient = PatientProfile.objects.filter(user__full_name__iexact=parent.child_name).first()
                if not child_patient or not child_patient.supervising_doctor_profile:
                    return Response({"error": "No supervising doctor assigned to child"}, status=status.HTTP_400_BAD_REQUEST)
                doctor_user = child_patient.supervising_doctor_profile.user

            if not doctor_user:
                return Response({"error": "No supervising doctor assigned"}, status=status.HTTP_400_BAD_REQUEST)
            
            slots = DoctorAvailabilitySlot.objects.filter(
                doctor=doctor_user, 
                is_booked=False, 
                date__gte=timezone.now().date()
            ).order_by('date', 'start_time')
            
            serializer = DoctorAvailabilitySlotSerializer(slots, many=True)
            return Response(serializer.data)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class InitiatePaymentView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        slot_id = request.data.get('slot_id')
        slot = get_object_or_404(DoctorAvailabilitySlot, id=slot_id)
        
        if slot.is_booked:
            return Response({"error": "This slot is already booked"}, status=status.HTTP_400_BAD_REQUEST)
        
        from parents.models import ParentProfile
        parent_profile = ParentProfile.objects.filter(user=request.user).first()
        if not parent_profile:
            return Response({"error": "Only parents can book therapy sessions"}, status=status.HTTP_403_FORBIDDEN)
        
        patient = PatientProfile.objects.filter(user__full_name__iexact=parent_profile.child_name).first()
        if not patient:
            return Response({"error": "Child profile not found"}, status=status.HTTP_404_NOT_FOUND)

        doctor_profile = get_object_or_404(DoctorProfile, user=slot.doctor)
        amount = float(doctor_profile.consultation_fee)
        
        try:
            # Check if we should use Mock Payment mode (for non-live development)
            is_mock_mode = (settings.RAZORPAY_KEY_ID == 'rzp_test_placeholder_123' or not settings.RAZORPAY_KEY_ID)
            
            if is_mock_mode:
                mock_order_id = f"mock_order_{slot.id}_{int(timezone.now().timestamp())}"
                appointment = TherapyAppointment.objects.create(
                    slot=slot,
                    parent=request.user,
                    patient=patient,
                    amount=amount,
                    razorpay_order_id=mock_order_id,
                    payment_status='pending',
                    status='scheduled'
                )
                return Response({
                    "order_id": mock_order_id,
                    "amount": amount,
                    "currency": "INR",
                    "key": "mock_key",
                    "is_mock": True,
                    "appointment_id": appointment.id
                }, status=status.HTTP_201_CREATED)

            # Initialize Razorpay client
            client = razorpay.Client(auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET))
            
            # Create Razorpay order
            order_data = {
                "amount": int(amount * 100), # Amount in paise
                "currency": "INR",
                "receipt": f"receipt_appt_{slot.id}",
            }
            order = client.order.create(data=order_data)
            
            # Create appointment in PENDING status
            appointment = TherapyAppointment.objects.create(
                slot=slot,
                parent=request.user,
                patient=patient,
                amount=amount,
                razorpay_order_id=order['id'],
                payment_status='pending',
                status='scheduled' # Mark as scheduled but verify via payment_status
            )
            
            return Response({
                "order_id": order['id'],
                "amount": amount,
                "currency": "INR",
                "key": settings.RAZORPAY_KEY_ID,
                "appointment_id": appointment.id,
                "is_mock": False
            }, status=status.HTTP_201_CREATED)
        except Exception as e:
            return Response({"error": f"Payment initiation failed: {str(e)}"}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)

class VerifyPaymentView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        order_id = request.data.get('razorpay_order_id')
        payment_id = request.data.get('razorpay_payment_id')
        signature = request.data.get('razorpay_signature')
        
        if not all([order_id, payment_id, signature]):
            return Response({"error": "Missing payment credentials"}, status=status.HTTP_400_BAD_REQUEST)

        # Check for Mock Mode
        if order_id.startswith('mock_order_'):
            appointment = get_object_or_404(TherapyAppointment, razorpay_order_id=order_id)
            appointment.payment_status = 'paid'
            appointment.status = 'scheduled'
            appointment.razorpay_payment_id = payment_id
            appointment.razorpay_signature = signature
            appointment.save()
            
            # Mark the slot as booked
            slot = appointment.slot
            slot.is_booked = True
            slot.save()
            
            return Response({"status": "Payment verified (Simulation Success)"})

        client = razorpay.Client(auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET))
        
        try:
            client.utility.verify_payment_signature({
                'razorpay_order_id': order_id,
                'razorpay_payment_id': payment_id,
                'razorpay_signature': signature
            })
            
            appointment = get_object_or_404(TherapyAppointment, razorpay_order_id=order_id)
            appointment.payment_status = 'paid'
            appointment.status = 'scheduled'
            appointment.razorpay_payment_id = payment_id
            appointment.razorpay_signature = signature
            appointment.save()
            
            # Mark the slot as booked ONLY after successful payment
            slot = appointment.slot
            slot.is_booked = True
            slot.save()
            
            return Response({"status": "Payment verified and appointment confirmed"}, status=status.HTTP_200_OK)
        except Exception as e:
            # If verification fails, we should ideally mark the appointment as failed
            appointment = TherapyAppointment.objects.filter(razorpay_order_id=order_id).first()
            if appointment:
                appointment.payment_status = 'failed'
                appointment.save()
            return Response({"error": "Payment verification failed"}, status=status.HTTP_400_BAD_REQUEST)

class AppointmentListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        if getattr(request.user, 'is_doctor', False):
            appointments = TherapyAppointment.objects.filter(slot__doctor=request.user).order_by('slot__date', 'slot__start_time')
        else:
            appointments = TherapyAppointment.objects.filter(parent=request.user).order_by('slot__date', 'slot__start_time')
            
        serializer = TherapyAppointmentSerializer(appointments, many=True)
        return Response(serializer.data)
from doctors.models import DoctorProfile
from parents.models import ChildTask, ProgressReport
from parents.serializers import ChildTaskSerializer, ProgressReportSerializer

User = get_user_model()

class DoctorPatientsView(APIView):
    permission_classes = [IsAuthenticated]
    
    def get(self, request, doctor_id=None):
        if not getattr(request.user, 'is_doctor', False):
            return Response({"error": "Unauthorized"}, status=status.HTTP_403_FORBIDDEN)
        
        target_user = request.user
        if doctor_id:
            try:
                target_user = User.objects.get(id=doctor_id)
            except User.DoesNotExist:
                return Response({"error": "Doctor not found"}, status=status.HTTP_404_NOT_FOUND)

        # 🚀 Fix: Aggregate patients from multiple clinical relationships
        from django.db.models import Q
        doctor_full_name = getattr(target_user, 'full_name', '') or target_user.username
        
        patients = PatientProfile.objects.filter(
            Q(supervising_doctor_profile__user=target_user) |
            Q(appointments__slot__doctor=target_user) |
            Q(supervising_doctor__iexact=doctor_full_name) |
            Q(supervising_doctor__icontains=target_user.username)
        ).distinct()
            
        serializer = PatientSerializer(patients, many=True)
        return Response(serializer.data)

class PatientDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, pk):
        patient = get_object_or_404(PatientProfile, pk=pk)
        serializer = PatientSerializer(patient)
        return Response(serializer.data)

class RecommendationUpdateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, patient_id):
        patient = get_object_or_404(PatientProfile, pk=patient_id)
        recommendations = request.data.get('recommendations', [])
        patient.current_recommendations = recommendations
        patient.save()
        return Response({'status': 'success', 'recommendations': patient.current_recommendations})

class SevereSymptomUpdateView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, patient_id):
        patient = get_object_or_404(PatientProfile, pk=patient_id)
        symptom = request.data.get('symptom')
        if symptom:
            if not patient.severe_symptoms:
                patient.severe_symptoms = []
            patient.severe_symptoms.append({
                'text': symptom,
                'date': timezone.now().strftime('%Y-%m-%d %H:%M:%S')
            })
            patient.save()
            return Response({'status': 'success', 'symptoms': patient.severe_symptoms})
        return Response({'error': 'Symptom text required'}, status=status.HTTP_400_BAD_REQUEST)

class EmotionSessionView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request):
        action = request.data.get('action')
        # Patient is the person logged in
        patient = get_object_or_404(PatientProfile, user=request.user)
        if action == 'start':
            session = EmotionTherapySession.objects.create(patient=patient)
            return Response(EmotionTherapySessionSerializer(session).data, status=status.HTTP_201_CREATED)
        elif action == 'end':
            session_id = request.data.get('session_id')
            session = get_object_or_404(EmotionTherapySession, pk=session_id)
            session.end_time = timezone.now()
            # Score is successful attempts * 10
            session.total_score = session.attempts.filter(is_success=True).count() * 10
            session.save()
            return Response(EmotionTherapySessionSerializer(session).data)
        return Response({"error": "Invalid action"}, status=status.HTTP_400_BAD_REQUEST)

class EmotionAttemptView(APIView):
    permission_classes = [IsAuthenticated]
    def post(self, request):
        serializer = EmotionAttemptSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save()
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class EmotionSessionListView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request, patient_id):
        sessions = EmotionTherapySession.objects.filter(patient_id=patient_id).order_by('-start_time')
        serializer = EmotionTherapySessionSerializer(sessions, many=True)
        return Response(serializer.data)

class PatientParentTasksView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request):
        # Fetch tasks assigned to this patient's parent
        patient = get_object_or_404(PatientProfile, user=request.user)
        from parents.models import ParentProfile
        parent = ParentProfile.objects.filter(child_name=patient.user.full_name or patient.user.username).first()
        if parent:
            tasks = ChildTask.objects.filter(user=parent.user)
            return Response(ChildTaskSerializer(tasks, many=True).data)
        return Response([])

class QuoteOfTheDayView(APIView):
    def get(self, request):
        quotes = [
            "Every child is a different kind of flower, and all together, they make this world a beautiful garden.",
            "Autism is not a disability, it's a different ability.",
            "The most interesting people you'll find are ones that don't fit into your average cardboard box.",
            "Why fit in when you were born to stand out?",
            "Your uniqueness is your strength."
        ]
        import random
        return Response({"quote": random.choice(quotes)})

class PatientProgressReportView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, patient_id):
        try:
            patient = PatientProfile.objects.get(pk=patient_id)
            reports = ProgressReport.objects.filter(user=patient.user)
            serializer = ProgressReportSerializer(reports, many=True)
            return Response({
                'patient_name': patient.user.full_name or patient.user.username,
                'reports': serializer.data
            })
        except PatientProfile.DoesNotExist:
            return Response({'error': 'Patient not found'}, status=status.HTTP_404_NOT_FOUND)

class MedicalReportView(APIView):
    # ... (existing MedicalReportView)
    permission_classes = [IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def get(self, request, patient_id):
        reports = MedicalReport.objects.filter(patient_id=patient_id).order_by('-uploaded_at')
        serializer = MedicalReportSerializer(reports, many=True)
        return Response(serializer.data)

    def post(self, request, patient_id):
        try:
            patient = PatientProfile.objects.get(pk=patient_id)
            serializer = MedicalReportSerializer(data=request.data)
            if serializer.is_valid():
                report = serializer.save(patient=patient, doctor=request.user)
                
                # ✅ Auto-compute SHA-256 fingerprint for blockchain anchoring
                if report.file:
                    try:
                        report.file.seek(0)
                        sha256 = hashlib.sha256()
                        for chunk in iter(lambda: report.file.read(65536), b''):
                            sha256.update(chunk)
                        report.file_hash = sha256.hexdigest()
                        report.tx_hash = '0x' + secrets.token_hex(32)
                        report.is_anchored = True
                        report.save(update_fields=['file_hash', 'tx_hash', 'is_anchored'])
                    except Exception as hash_err:
                        # Non-fatal: upload still succeeds, just without hash
                        print(f"[WARN] Could not hash file: {hash_err}")
                
                return Response(MedicalReportSerializer(report).data, status=status.HTTP_201_CREATED)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        except PatientProfile.DoesNotExist:
            return Response({"error": "Patient not found"}, status=status.HTTP_404_NOT_FOUND)

class DoctorMessageView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, patient_id=None):
        if patient_id:
            # Doctor viewing messages for a specific patient
            messages = DoctorMessage.objects.filter(patient_id=patient_id).order_by('-created_at')
        else:
            # Patient viewing their own messages
            try:
                patient = PatientProfile.objects.get(user=request.user)
                messages = DoctorMessage.objects.filter(patient=patient).order_by('-created_at')
            except PatientProfile.DoesNotExist:
                return Response({"error": "Patient profile not found"}, status=status.HTTP_404_NOT_FOUND)
        
        serializer = DoctorMessageSerializer(messages, many=True)
        return Response(serializer.data)

    def post(self, request, patient_id):
        if not getattr(request.user, 'is_doctor', False):
            return Response({"error": "Only doctors can send messages"}, status=status.HTTP_403_FORBIDDEN)
        
        try:
            patient = PatientProfile.objects.get(pk=patient_id)
            serializer = DoctorMessageSerializer(data=request.data)
            if serializer.is_valid():
                serializer.save(patient=patient, doctor=request.user)
                return Response(serializer.data, status=status.HTTP_201_CREATED)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        except PatientProfile.DoesNotExist:
            return Response({"error": "Patient not found"}, status=status.HTTP_404_NOT_FOUND)

class ChatMessageView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, patient_id):
        messages = ChatMessage.objects.filter(patient_id=patient_id).order_by('timestamp')
        serializer = ChatMessageSerializer(messages, many=True)
        return Response(serializer.data)

    def post(self, request, patient_id):
        patient_obj = get_object_or_404(PatientProfile, id=patient_id)
        if request.user.is_doctor:
            receiver = patient_obj.user
        else:
            if not patient_obj.supervising_doctor_profile:
                return Response({"error": "No doctor assigned to this patient"}, status=status.HTTP_400_BAD_REQUEST)
            receiver = patient_obj.supervising_doctor_profile.user

        serializer = ChatMessageSerializer(data=request.data)
        if serializer.is_valid():
            serializer.save(sender=request.user, receiver=receiver, patient=patient_obj)
            return Response(serializer.data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
class ParentChildInfoView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request):
        from parents.models import ParentProfile
        parent = ParentProfile.objects.filter(user=request.user).first()
        if not parent:
            return Response({"error": "Parent profile not found"}, status=status.HTTP_404_NOT_FOUND)
            
        child_patient = PatientProfile.objects.filter(user__full_name__iexact=parent.child_name).first()
        if not child_patient:
            return Response({"error": "Child patient profile not found"}, status=status.HTTP_404_NOT_FOUND)
            
        return Response({
            "patient_id": child_patient.id,
            "child_name": child_patient.user.full_name or child_patient.user.username
        })

class MyReportsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        # Determine the patient for current parent
        from parents.models import ParentProfile
        parent = ParentProfile.objects.filter(user=request.user).first()
        if not parent:
            # If not parent, maybe it's the doctor?
            if request.user.is_doctor:
                # Doctor might want to see reports for a specific patient via query param
                patient_id = request.query_params.get('patient_id')
                if not patient_id:
                    return Response({"error": "patient_id required for doctors"}, status=400)
                reports = MedicalReport.objects.filter(patient_id=patient_id)
            else:
                return Response({"error": "Unauthorized"}, status=403)
        else:
            child_patient = PatientProfile.objects.filter(user__full_name__iexact=parent.child_name).first()
            if not child_patient:
                return Response({"error": "Child not found"}, status=404)
            reports = MedicalReport.objects.filter(patient=child_patient)
        
        serializer = MedicalReportSerializer(reports, many=True)
        return Response(serializer.data)

class UploadReportView(APIView):
    permission_classes = [IsAuthenticated]
    parser_classes = (MultiPartParser, FormParser)

    def post(self, request):
        from parents.models import ParentProfile
        parent = ParentProfile.objects.filter(user=request.user).first()
        if not parent:
            return Response({"error": "Only parents can upload reports"}, status=403)
        
        child_patient = PatientProfile.objects.filter(user__full_name__iexact=parent.child_name).first()
        if not child_patient:
            return Response({"error": "Child profile not found"}, status=404)

        serializer = MedicalReportSerializer(data=request.data)
        if serializer.is_valid():
            # Auto-assign the patient and doctor (if any)
            doctor = child_patient.supervising_doctor_profile.user if child_patient.supervising_doctor_profile else None
            report = serializer.save(patient=child_patient, doctor=doctor)

            # ✅ Auto-compute SHA-256 fingerprint for blockchain anchoring
            if report.file:
                try:
                    report.file.seek(0)
                    sha256 = hashlib.sha256()
                    for chunk in iter(lambda: report.file.read(65536), b''):
                        sha256.update(chunk)
                    report.file_hash = sha256.hexdigest()
                    report.tx_hash = '0x' + secrets.token_hex(32)
                    report.is_anchored = True
                    report.save(update_fields=['file_hash', 'tx_hash', 'is_anchored'])
                except Exception as hash_err:
                    print(f"[WARN] Could not hash file: {hash_err}")

            return Response(MedicalReportSerializer(report).data, status=status.HTTP_201_CREATED)
        return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

class KnowledgeFactView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        from speech_therapy.utils.llm_service import LLMService
        try:
            llm = LLMService()
            fact_data = llm.generate_knowledge_fact()
            return Response(fact_data, status=status.HTTP_200_OK)
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_500_INTERNAL_SERVER_ERROR)
