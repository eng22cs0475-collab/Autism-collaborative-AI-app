from django.urls import path # type: ignore
from .views import SessionStartView, EmotionDetectView, SessionEndView, SessionListView # type: ignore

urlpatterns = [
    path('start/', SessionStartView.as_view(), name='session-start'),
    path('detect/', EmotionDetectView.as_view(), name='emotion-detect'),
    path('end/', SessionEndView.as_view(), name='session-end'),
    path('sessions/', SessionListView.as_view(), name='session-list'),
]
