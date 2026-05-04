"""
URL configuration for autism_care project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.0/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static
from patients import views as patient_views

urlpatterns = [
    path('admin/', admin.site.urls),
    path('api/accounts/', include('accounts.urls')),
    path('api/admin-panel/', include('admin_panel.urls')),
    path('api/doctors/', include('doctors.urls')),
    path('api/patients/', include('patients.urls')),
    path('api/patients/emotion-session/', patient_views.EmotionSessionView.as_view(), name='root-emotion-session'),
    path('api/patients/emotion-attempt/', patient_views.EmotionAttemptView.as_view(), name='root-emotion-attempt'),
    path('api/parents/', include('parents.urls')),
    path('api/speech-therapy/', include('speech_therapy.urls')),
    path('api/emotion-recognition/', include('emotion_recognition.urls')),
] + static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
 
