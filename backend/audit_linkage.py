import os
import sys
import django

# Add the project path to sys.path
sys.path.append(os.getcwd())
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'autism_care.settings')
django.setup()

from parents.models import ParentProfile
from patients.models import PatientProfile

def audit_linkage():
    print("=== Parent to Patient Linkage Audit ===")
    parents = ParentProfile.objects.all()
    for parent in parents:
        print(f"Parent: {parent.user.username} | Expected Child Name: '{parent.child_name}'")
        
        # Searching for child by full name
        child_patient = PatientProfile.objects.filter(user__full_name__iexact=parent.child_name).first()
        if not child_patient:
            child_patient = PatientProfile.objects.filter(user__username__iexact=parent.child_name).first()
            
        if child_patient:
            print(f"  [SUCCESS] Linked to Patient: {child_patient.user.full_name} (ID: {child_patient.id})")
        else:
            print(f"  [ERROR] No matching patient found for '{parent.child_name}'")
            # Suggesting close matches
            matches = PatientProfile.objects.all()
            if matches:
                 print("  Nearby Matches available in database:")
                 for m in matches:
                     print(f"    - '{m.user.full_name}' (Username: {m.user.username})")
    print("=======================================")

if __name__ == "__main__":
    audit_linkage()
