import os
import django
import sys
import json
sys.path.append(r'c:\Users\swarn\Downloads\Autism-collaborative-monitoring-platform-main (1)\Autism-collaborative-monitoring-platform-main\backend')
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'autism_care.settings')
django.setup()

from django.contrib.auth import get_user_model
User = get_user_model()

with open('user_dump.json', 'w') as f:
    users = list(User.objects.all().values('id', 'username', 'is_doctor', 'is_parent', 'is_patient', 'is_staff'))
    json.dump(users, f, indent=4)
print("Dumped users to user_dump.json")
