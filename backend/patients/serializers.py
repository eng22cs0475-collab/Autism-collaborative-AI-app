from rest_framework import serializers
from .models import PatientProfile, EmotionTherapySession, EmotionAttempt, MedicalReport, DoctorMessage, DoctorAvailabilitySlot, TherapyAppointment, ChatMessage

class DoctorAvailabilitySlotSerializer(serializers.ModelSerializer):
    consultation_fee = serializers.DecimalField(source='doctor.doctor_profile.consultation_fee', max_digits=10, decimal_places=2, read_only=True)
    class Meta:
        model = DoctorAvailabilitySlot
        fields = ['id', 'doctor', 'date', 'start_time', 'end_time', 'is_booked', 'consultation_fee']
        read_only_fields = ['doctor', 'is_booked']

class TherapyAppointmentSerializer(serializers.ModelSerializer):
    doctor_name = serializers.CharField(source='slot.doctor.full_name', read_only=True)
    patient_name = serializers.CharField(source='patient.user.full_name', read_only=True)
    date = serializers.DateField(source='slot.date', read_only=True)
    start_time = serializers.TimeField(source='slot.start_time', read_only=True)
    end_time = serializers.TimeField(source='slot.end_time', read_only=True)

    class Meta:
        model = TherapyAppointment
        fields = [
            'id', 'slot', 'parent', 'patient', 'status', 'created_at', 
            'doctor_name', 'patient_name', 'date', 'start_time', 'end_time',
            'amount', 'payment_status', 'razorpay_order_id', 'razorpay_payment_id'
        ]
        read_only_fields = ['parent', 'status', 'created_at', 'amount', 'payment_status', 'razorpay_order_id', 'razorpay_payment_id']

class PatientSerializer(serializers.ModelSerializer):
    username = serializers.CharField(source='user.username', read_only=True)
    full_name = serializers.CharField(source='user.full_name', read_only=True)
    doctor_city = serializers.SerializerMethodField()
    autism_stage = serializers.SerializerMethodField()
    has_anchored_reports = serializers.SerializerMethodField()
    
    class Meta:
        model = PatientProfile
        fields = ['id', 'user', 'username', 'full_name', 'age', 'city', 'doctor_city', 'autism_stage', 'hospital', 'supervising_doctor', 'current_recommendations', 'severe_symptoms', 'therapy_start_date', 'is_approved', 'has_anchored_reports']

    def get_doctor_city(self, obj):
        if obj.supervising_doctor_profile:
            return obj.supervising_doctor_profile.city
        return obj.city or "Not specified"

    def get_autism_stage(self, obj):
        from parents.models import ParentProfile
        patient_name = obj.user.full_name or obj.user.username
        parent = ParentProfile.objects.filter(child_name=patient_name).first()
        if parent and parent.autism_stage:
            return parent.autism_stage
        return "Not specified"

    def get_has_anchored_reports(self, obj):
        return obj.medical_reports.filter(is_anchored=True).exists()

class EmotionAttemptSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmotionAttempt
        fields = '__all__'

class EmotionTherapySessionSerializer(serializers.ModelSerializer):
    attempts = EmotionAttemptSerializer(many=True, read_only=True)
    
    class Meta:
        model = EmotionTherapySession
        fields = ['id', 'patient', 'start_time', 'end_time', 'total_score', 'attempts']

class MedicalReportSerializer(serializers.ModelSerializer):
    class Meta:
        model = MedicalReport
        fields = ['id', 'patient', 'doctor', 'title', 'file', 'report_type', 'file_hash', 'tx_hash', 'is_anchored', 'uploaded_at']
        read_only_fields = ['patient', 'doctor', 'uploaded_at']

class DoctorMessageSerializer(serializers.ModelSerializer):
    doctor_name = serializers.CharField(source='doctor.full_name', read_only=True)
    
    class Meta:
        model = DoctorMessage
        fields = ['id', 'patient', 'doctor', 'doctor_name', 'message', 'created_at', 'is_read']
        read_only_fields = ['patient', 'doctor', 'created_at']

class ChatMessageSerializer(serializers.ModelSerializer):
    sender_name = serializers.CharField(source='sender.full_name', read_only=True)
    is_doctor = serializers.BooleanField(source='sender.is_doctor', read_only=True)
    
    class Meta:
        model = ChatMessage
        fields = ['id', 'sender', 'sender_name', 'is_doctor', 'receiver', 'patient', 'content', 'timestamp', 'is_read']
        read_only_fields = ['sender', 'receiver', 'patient', 'timestamp', 'is_read']
