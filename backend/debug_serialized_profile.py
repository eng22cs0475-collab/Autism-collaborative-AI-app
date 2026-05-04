import os
import django
import sys
import json
from rest_framework.test import APIRequestFactory, force_authenticate

# Add the project directory to the sys.path
sys.path.append(os.getcwd())

# Set the settings module
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'autism_care.settings')
django.setup()

from parents.models import ParentProfile
from parents.views import ParentProfileView
from django.contrib.auth import get_user_model

User = get_user_model()
user = User.objects.get(username='Disha Mitra') # Assuming this is the user from screenshot

factory = APIRequestFactory()
request = factory.get('/api/parents/profile/')
force_authenticate(request, user=user)

view = ParentProfileView.as_view()
response = view(request)

print("--- Serialized Output ---")
# Use a custom encoder or handle non-serializable objects (though DRF response.data should be JSON-serializable)
print(json.dumps(response.data, indent=4))
