import os
import django
import sys

# Set up Django environment
sys.path.append(r'c:\Users\swarn\Downloads\Autism-collaborative-monitoring-platform-main (1)\Autism-collaborative-monitoring-platform-main\backend')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'autism_care.settings')
django.setup()

from django.contrib.auth import get_user_model
from doctors.models import DoctorProfile
from parents.models import ParentProfile

User = get_user_model()

print("--- USERS ---")
users = User.objects.all().order_by('-date_joined')[:10]
for u in users:
    print(f"ID: {u.id}, Username: {u.username}, Email: {u.email}, Roles: D:{u.is_doctor} Pr:{u.is_parent} Pt:{u.is_patient}")

print("\n--- DOCTOR PROFILES ---")
drs = DoctorProfile.objects.all().order_by('-id')[:10]
for d in drs:
    print(f"ID: {d.id}, User: {d.user.email}, EmployeeID: {d.employee_id}, Approved: {d.is_approved}")

print("\n--- PARENT PROFILES ---")
parents = ParentProfile.objects.all().order_by('-id')[:10]
for p in parents:
    print(f"ID: {p.id}, User: {p.user.email}, ParentID: {p.parent_id}, Approved: {p.is_approved}")

print("\n--- ORPHANED USERS (No Profile) ---")
for u in User.objects.all():
    if u.is_staff or u.is_superuser: continue
    has_profile = False
    if u.is_doctor and hasattr(u, 'doctor_profile'): has_profile = True
    if u.is_parent and hasattr(u, 'parent_profile'): has_profile = True
    if u.is_patient and hasattr(u, 'patient_profile'): has_profile = True
    
    if not has_profile:
        print(f"Orphaned User: {u.email} (ID: {u.id}, Roles: D:{u.is_doctor} Pr:{u.is_parent} Pt:{u.is_patient})")
