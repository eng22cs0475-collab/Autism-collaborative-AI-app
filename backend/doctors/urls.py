from django.urls import path
from .views import DoctorDataView, DoctorProfileUpdateView

urlpatterns = [
    path('doctor-data/', DoctorDataView.as_view(), name='doctor_data'),
    path('profile/', DoctorProfileUpdateView.as_view(), name='doctor_profile'),
]
