from rest_framework import serializers # type: ignore
from .models import EmotionSession, EmotionEvent, EmotionSummary, Scenario # type: ignore

class ScenarioSerializer(serializers.ModelSerializer):
    class Meta:
        model = Scenario
        fields = '__all__'

class EmotionSessionSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmotionSession
        fields = '__all__'

class EmotionEventSerializer(serializers.ModelSerializer):
    class Meta:
        model = EmotionEvent
        fields = '__all__'

class EmotionSummarySerializer(serializers.ModelSerializer):
    class Meta:
        model = EmotionSummary
        fields = '__all__'
