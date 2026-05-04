import os
import django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'autism_care.settings')
django.setup()

from django.contrib.auth import get_user_model
User = get_user_model()

print("--- User Audit ---")
for u in User.objects.all():
    print(f"Username: '{u.username}', ID: {u.id}")
