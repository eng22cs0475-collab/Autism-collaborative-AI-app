import os
import django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'autism_care.settings')
django.setup()

from patients.models import PatientProfile

print("--- Patient Linkage Check ---")
patients = PatientProfile.objects.all()
for p in patients:
    print(f"Patient Username: {p.user.username}, Registered Parent: {p.registered_parent}")
