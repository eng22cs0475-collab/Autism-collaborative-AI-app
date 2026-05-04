import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'autism_care.settings')
django.setup()

from accounts.models import User
from parents.models import ParentProfile

u = User.objects.filter(email='jane.parent@gmail.com').first()
if u:
    u.set_password('Password123')
    u.save()
    print("Password reset successfully!")
else:
    print("User not found.")
