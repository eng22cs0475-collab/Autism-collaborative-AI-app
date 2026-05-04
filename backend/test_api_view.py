import os
import django
import json
from django.test import RequestFactory
from django.contrib.auth import get_user_model

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'autism_care.settings')
django.setup()

from patients.views import EmotionSessionView
from patients.models import PatientProfile

User = get_user_model()
factory = RequestFactory()

# Find a patient user
patient_profile = PatientProfile.objects.first()
if not patient_profile:
    print("No patient profile found!")
    exit(1)

user = patient_profile.user
print(f"Testing with user: {user.username} (Is Patient: {user.is_patient})")

# Test Start Session
request = factory.post('/api/patients/emotion-session/', 
                      data=json.dumps({'action': 'start'}),
                      content_type='application/json')
request.user = user

view = EmotionSessionView.as_view()
response = view(request)

print(f"Response Status: {response.status_code}")
print(f"Response Data: {response.data}")
