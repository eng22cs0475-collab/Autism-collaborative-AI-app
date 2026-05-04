import os
import django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'autism_care.settings')
django.setup()

from parents.models import ProgressReport
from patients.models import PatientProfile
from django.contrib.auth.models import User

print("--- Data Debug ---")
reports = ProgressReport.objects.all()
print(f"Total ProgressReports: {reports.count()}")
for r in reports:
    print(f"Report ID: {r.id}, User: {r.user.username}, Category: {r.category}, IsDummy: {getattr(r, 'is_dummy', 'N/A')}")

patients = PatientProfile.objects.all()
print(f"\nTotal Patients: {patients.count()}")
for p in patients:
    full_name = p.user.get_full_name() or p.user.username
    print(f"Patient Name: {full_name}, PK: {p.pk}, Username: {p.user.username}")

print("\n--- Match Check ---")
for p in patients:
    match_count = ProgressReport.objects.filter(user=p.user).count()
    username = p.user.username
    print(f"Patient {username} (PK {p.pk}) has {match_count} reports linked to their user.")
