from django.db import models
from django.conf import settings

class DoctorProfile(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='doctor_profile')
    employee_id = models.CharField(max_length=50, unique=True, null=True, blank=True)
    hospital_name = models.CharField(max_length=200, null=True, blank=True)
    specialization = models.CharField(max_length=100)
    city = models.CharField(max_length=100, null=True, blank=True)
    license_number = models.CharField(max_length=50, unique=True, null=True, blank=True)
    is_approved = models.BooleanField(default=False)
    consultation_fee = models.DecimalField(max_digits=10, decimal_places=2, default=500.00)
    profile_photo = models.ImageField(upload_to='doctor_profiles/', null=True, blank=True)

    def __str__(self):
        return f"Dr. {self.user.username} - {self.specialization}"
