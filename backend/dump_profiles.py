import os
import django
import sys
import json
sys.path.append(r'c:\Users\swarn\Downloads\Autism-collaborative-monitoring-platform-main (1)\Autism-collaborative-monitoring-platform-main\backend')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'autism_care.settings')
django.setup()

from doctors.models import DoctorProfile
from patients.models import PatientProfile

print("Doctor Profiles:")
docs = list(DoctorProfile.objects.all().values('id', 'user_id', 'user__username'))
with open('doctor_dump.json', 'w') as f:
    json.dump(docs, f, indent=4)

print("Patient Profiles:")
pts = list(PatientProfile.objects.all().values('id', 'user_id', 'supervising_doctor_profile_id', 'supervising_doctor'))
with open('patient_dump.json', 'w') as f:
    json.dump(pts, f, indent=4)
