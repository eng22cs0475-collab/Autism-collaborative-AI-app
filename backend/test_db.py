import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'autism_care.settings')
django.setup()

from rest_framework.test import APIRequestFactory, force_authenticate
from patients.models import PatientProfile
from patients.views import PatientDetailView

factory = APIRequestFactory()
view = PatientDetailView.as_view()

with open('output.txt', 'w') as f:
    for p in PatientProfile.objects.all():
        request = factory.get(f'/api/patients/{p.id}/')
        force_authenticate(request, user=p.user)
        response = view(request, pk=p.id)
        response.render()
        f.write(f"Response for {p.id}: {response.status_code} - {response.content.decode()}\n")
