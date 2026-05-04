import os
import django
import sys

# Set up Django environment
sys.path.append(r'c:\Users\swarn\Downloads\Autism-collaborative-monitoring-platform-main (1)\Autism-collaborative-monitoring-platform-main\backend')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'autism_care.settings')
django.setup()

from django.contrib.auth import get_user_model
from doctors.models import DoctorProfile

User = get_user_model()

email = 'abhay@gmail.com'
employee_id = 'EPT555'

print(f"Checking for email: {email}")
user_exists = User.objects.filter(email=email).exists()
print(f"User exists: {user_exists}")
if user_exists:
    user = User.objects.get(email=email)
    print(f"User ID: {user.id}, Username: {user.username}, Role: {'Doctor' if user.is_doctor else 'Other'}")

print(f"\nChecking for employee_id: {employee_id}")
doctor_exists = DoctorProfile.objects.filter(employee_id=employee_id).exists()
print(f"Doctor profile exists: {doctor_exists}")
if doctor_exists:
    dr = DoctorProfile.objects.get(employee_id=employee_id)
    print(f"Doctor ID: {dr.id}, User: {dr.user.email}")

# Now try registration via API with DUPLICATE data
import requests
url = 'http://localhost:8000/api/accounts/register/doctor/'
payload = {
    "user": {
        "full_name": "Dr Abhay Pathak",
        "email": "abhay@gmail.com",
        "password": "Swarna#12"
    },
    "specialization": "Neurologist",
    "employee_id": "EPT555",
    "hospital_name": "Manipal Hospitals",
    "city": "Ranchi"
}

print(f"\nAttempting DUPLICATE registration via API at {url}")
try:
    response = requests.post(url, json=payload)
    print(f"Status Code: {response.status_code}")
    print(f"Response Data: {response.json()}")
except Exception as e:
    print(f"Error during API call: {e}")
