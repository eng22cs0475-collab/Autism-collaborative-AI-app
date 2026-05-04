from django.urls import path
from .views import LoginView, RegisterDoctorView, RegisterParentView, RegisterPatientView, RegisteredChildrenView, ResetPasswordView, ForgotPatientIDView, ResetPatientIDView

urlpatterns = [
    path('login/', LoginView.as_view(), name='login'),
    path('register/doctor/', RegisterDoctorView.as_view(), name='register_doctor'),
    path('register/parent/', RegisterParentView.as_view(), name='register_parent'),
    path('register/patient/', RegisterPatientView.as_view(), name='register_patient'),
    path('registered-children/', RegisteredChildrenView.as_view(), name='registered_children'),
    path('reset-password/', ResetPasswordView.as_view(), name='reset_password'),
    path('forgot-patient-id/', ForgotPatientIDView.as_view(), name='forgot_patient_id'),
    path('reset-patient-id/', ResetPatientIDView.as_view(), name='reset_patient_id'),
]
