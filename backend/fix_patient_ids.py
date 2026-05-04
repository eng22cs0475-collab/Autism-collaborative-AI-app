import os
import django
import sys
sys.path.append(r'c:\Users\swarn\Downloads\Autism-collaborative-monitoring-platform-main (1)\Autism-collaborative-monitoring-platform-main\backend')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'autism_care.settings')
django.setup()

from patients.models import PatientProfile
from django.contrib.auth import get_user_model
User = get_user_model()

# Fix for EPT555 (Puja Mitra?)
p = PatientProfile.objects.filter(user__username='EPT555@patient.local').first()
if p:
    p.patient_id = 'EPT555'
    p.save()
    print(f"Fixed patient_id for {p.user.username}")
else:
    print("Patient EPT555@patient.local not found")

# Fix for others if needed
# PAT-001@patient.local -> PAT-001
p2 = PatientProfile.objects.filter(user__username='PAT-001@patient.local').first()
if p2:
    p2.patient_id = 'PAT-001'
    p2.save()
    print(f"Fixed patient_id for {p2.user.username}")
