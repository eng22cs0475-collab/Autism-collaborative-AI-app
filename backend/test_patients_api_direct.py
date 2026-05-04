import os
import django
import sys
import json

sys.path.append(r'c:\Users\swarn\Downloads\Autism-collaborative-monitoring-platform-main (1)\Autism-collaborative-monitoring-platform-main\backend')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'autism_care.settings')
django.setup()

from django.test import Client
from django.contrib.auth import get_user_model
from rest_framework.authtoken.models import Token

User = get_user_model()
client = Client()

# Find the first doctor
doctor_user = User.objects.filter(is_doctor=True).first()
if not doctor_user:
    print("No doctor found")
    sys.exit()

token, _ = Token.objects.get_or_create(user=doctor_user)
url = f'/api/patients/doctor/{doctor_user.id}/'

print(f"Testing for Doctor: {doctor_user.email} (ID: {doctor_user.id})")
print(f"GET {url} with Token {token.key}")

response = client.get(url, HTTP_AUTHORIZATION=f'Token {token.key}')

print(f"Status Code: {response.status_code}")
try:
    print("Response JSON:")
    print(json.dumps(response.json(), indent=2))
except Exception as e:
    print("Response Content:")
    print(response.content)
