from rest_framework import serializers
from .models import (
    SpeechTherapyPrompt,
    SpeechTherapySession,
    SpeechAttempt,
    PhonemeMetrics,
    RepetitionMetrics,
    SpeechProgressSummary
)

class SpeechTherapyPromptSerializer(serializers.ModelSerializer):
    class Meta:
        model = SpeechTherapyPrompt
        fields = '__all__'

class SpeechAttemptSerializer(serializers.ModelSerializer):
    class Meta:
        model = SpeechAttempt
        fields = '__all__'

class SpeechTherapySessionSerializer(serializers.ModelSerializer):
    attempts = SpeechAttemptSerializer(many=True, read_only=True)
    
    class Meta:
        model = SpeechTherapySession
        fields = '__all__'
        read_only_fields = ['patient']

class PhonemeMetricsSerializer(serializers.ModelSerializer):
    class Meta:
        model = PhonemeMetrics
        fields = '__all__'

class RepetitionMetricsSerializer(serializers.ModelSerializer):
    class Meta:
        model = RepetitionMetrics
        fields = '__all__'

class SpeechProgressSummarySerializer(serializers.ModelSerializer):
    class Meta:
        model = SpeechProgressSummary
        fields = '__all__'
