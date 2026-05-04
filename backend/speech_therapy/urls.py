from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import (
    SpeechTherapyPromptViewSet,
    SpeechTherapySessionViewSet,
    SpeechAttemptViewSet,
    PhonemeMetricsViewSet,
    SpeechProgressSummaryViewSet
)

router = DefaultRouter()
router.register(r'prompt', SpeechTherapyPromptViewSet, basename='speech-prompt')
router.register(r'session', SpeechTherapySessionViewSet, basename='speech-session')
router.register(r'attempt', SpeechAttemptViewSet, basename='speech-attempt')
router.register(r'metrics', PhonemeMetricsViewSet, basename='speech-metrics')
router.register(r'progress', SpeechProgressSummaryViewSet, basename='speech-progress')

urlpatterns = [
    path('', include(router.urls)),
]
