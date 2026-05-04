import os
import django
import sys
import json
from django.test import Client
from django.contrib.auth import get_user_model

sys.path.append(r'c:\Users\swarn\Downloads\Autism-collaborative-monitoring-platform-main (1)\Autism-collaborative-monitoring-platform-main\backend')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'autism_care.settings')
django.setup()

User = get_user_model()
client = Client()

doctor = User.objects.filter(is_doctor=True).first()
if not doctor:
    print("No doctor found in DB")
    sys.exit()

url = f'/api/patients/doctor/{doctor.id}/'
print(f"Testing URL: {url} for user {doctor.username}")

from rest_framework.authtoken.models import Token
token, _ = Token.objects.get_or_create(user=doctor)

response = client.get(url, HTTP_AUTHORIZATION=f'Token {token.key}')
print(f"Status: {response.status_code}")
try:
    print("Content:", response.json())
except:
    print("Content:", response.content)
