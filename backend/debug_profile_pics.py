import os
import django
import sys

# Add the project directory to the sys.path
sys.path.append(os.getcwd())

# Set the settings module
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'autism_care.settings')
django.setup()

from parents.models import ParentProfile
from django.contrib.auth import get_user_model

User = get_user_model()

print("--- Parent Profiles ---")
for profile in ParentProfile.objects.all():
    print(f"User: {profile.user.username}")
    print(f"Full Name: {profile.user.full_name}")
    print(f"Picture Field: {profile.profile_picture}")
    if profile.profile_picture:
        print(f"Picture Path: {profile.profile_picture.path}")
        print(f"File Exists: {os.path.exists(profile.profile_picture.path)}")
    print("-" * 20)
