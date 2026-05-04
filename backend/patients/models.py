from django.db import models
from django.conf import settings
from doctors.models import DoctorProfile

class PatientProfile(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='patient_profile')
    patient_id = models.CharField(max_length=50, unique=True, null=True, blank=True)
    registered_parent = models.CharField(max_length=100, null=True, blank=True)
    supervising_doctor = models.CharField(max_length=100, null=True, blank=True)
    supervising_doctor_profile = models.ForeignKey(DoctorProfile, on_delete=models.SET_NULL, null=True, blank=True, related_name='patients')
    age = models.PositiveIntegerField()
    city = models.CharField(max_length=100, null=True, blank=True)
    hospital = models.CharField(max_length=200, null=True, blank=True)
    current_recommendations = models.JSONField(default=list, blank=True, null=True, help_text="List of therapy recommendations from the doctor")
    severe_symptoms = models.JSONField(default=list, blank=True, null=True, help_text="List of severe symptoms requiring action")
    therapy_start_date = models.DateField(blank=True, null=True, help_text="Date when therapy officially started")
    is_approved = models.BooleanField(default=False)

    def __str__(self):
        return f"Patient: {self.user.username} (Age: {self.age})"

class EmotionTherapySession(models.Model):
    """Tracks an entire session of the Magic Mirror game."""
    patient = models.ForeignKey(PatientProfile, on_delete=models.CASCADE, related_name='emotion_sessions')
    start_time = models.DateTimeField(auto_now_add=True)
    end_time = models.DateTimeField(null=True, blank=True)
    total_score = models.IntegerField(default=0)
    
    def __str__(self):
        return f"Emotion Session {self.id} - {self.patient.user.username}"

class EmotionAttempt(models.Model):
    """Tracks individual emotion mimicry attempts within a session."""
    session = models.ForeignKey(EmotionTherapySession, on_delete=models.CASCADE, related_name='attempts')
    target_emotion = models.CharField(max_length=50)
    detected_emotion = models.CharField(max_length=50)
    confidence_score = models.IntegerField(default=0)
    is_success = models.BooleanField(default=False)
    timestamp = models.DateTimeField(auto_now_add=True)
    
    def __str__(self):
        return f"Attempt: {self.target_emotion} -> {self.detected_emotion} ({self.confidence_score}%)"
class MedicalReport(models.Model):
    REPORT_TYPES = [
        ('prescription', 'Prescription'),
        ('report', 'Test Report'),
        ('other', 'Other'),
    ]
    
    patient = models.ForeignKey(PatientProfile, on_delete=models.CASCADE, related_name='medical_reports')
    doctor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True)
    title = models.CharField(max_length=255)
    file = models.FileField(upload_to='medical_reports/')
    report_type = models.CharField(max_length=50, choices=REPORT_TYPES, default='prescription')
    
    # Blockchain Integrity Fields
    file_hash = models.CharField(max_length=64, null=True, blank=True, help_text="SHA-256 fingerprint of the file")
    tx_hash = models.CharField(max_length=100, null=True, blank=True, help_text="Polygon Transaction Hash")
    is_anchored = models.BooleanField(default=False, help_text="True if successfully recorded on blockchain")
    
    uploaded_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.title} - {self.patient.user.username}"

class DoctorMessage(models.Model):
    patient = models.ForeignKey(PatientProfile, on_delete=models.CASCADE, related_name='doctor_messages')
    doctor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='sent_messages')
    message = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)
    is_read = models.BooleanField(default=False)

    def __str__(self):
        return f"From Dr. {self.doctor.username} to {self.patient.user.username} at {self.created_at}"

class DoctorAvailabilitySlot(models.Model):
    doctor = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='availability_slots')
    date = models.DateField()
    start_time = models.TimeField()
    end_time = models.TimeField()
    is_booked = models.BooleanField(default=False)

    class Meta:
        ordering = ['date', 'start_time']
        unique_together = ['doctor', 'date', 'start_time']

    def __str__(self):
        return f"Dr. {self.doctor.username} - {self.date} at {self.start_time}"


class TherapyAppointment(models.Model):
    STATUS_CHOICES = [
        ('scheduled', 'Scheduled'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    ]
    slot = models.OneToOneField(DoctorAvailabilitySlot, on_delete=models.CASCADE, related_name='appointment')
    parent = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='parent_appointments')
    patient = models.ForeignKey(PatientProfile, on_delete=models.CASCADE, related_name='appointments')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='scheduled')
    amount = models.DecimalField(max_digits=10, decimal_places=2, default=0.00)
    payment_status = models.CharField(max_length=20, choices=[('pending', 'Pending'), ('paid', 'Paid'), ('failed', 'Failed')], default='pending')
    razorpay_order_id = models.CharField(max_length=100, null=True, blank=True)
    razorpay_payment_id = models.CharField(max_length=100, null=True, blank=True)
    razorpay_signature = models.CharField(max_length=200, null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Appointment for {self.patient.user.username} with Dr. {self.slot.doctor.username}"


class ChatMessage(models.Model):
    sender = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='sent_chat_messages')
    receiver = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='received_chat_messages')
    patient = models.ForeignKey(PatientProfile, on_delete=models.CASCADE, related_name='chat_messages')
    content = models.TextField()
    timestamp = models.DateTimeField(auto_now_add=True)
    is_read = models.BooleanField(default=False)

    class Meta:
        ordering = ['timestamp']

    def __str__(self):
        return f"From {self.sender.username} to {self.receiver.username} at {self.timestamp}"
