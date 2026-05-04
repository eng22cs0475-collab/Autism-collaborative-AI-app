from django.contrib import admin
from .models import (
    SpeechTherapyPrompt,
    SpeechTherapySession,
    SpeechAttempt,
    PhonemeMetrics,
    RepetitionMetrics,
    SpeechProgressSummary
)

@admin.register(SpeechTherapyPrompt)
class SpeechTherapyPromptAdmin(admin.ModelAdmin):
    list_display = ('text', 'difficulty_level', 'is_active')
    search_fields = ('text',)

@admin.register(SpeechTherapySession)
class SpeechTherapySessionAdmin(admin.ModelAdmin):
    list_display = ('id', 'patient', 'start_time', 'total_attempts', 'avg_accuracy')
    list_filter = ('start_time', 'patient')

@admin.register(SpeechAttempt)
class SpeechAttemptAdmin(admin.ModelAdmin):
    list_display = ('id', 'session', 'prompt', 'accuracy_score', 'repetition_index')
    list_filter = ('accuracy_score', 'repetition_index', 'stress_flag')

@admin.register(PhonemeMetrics)
class PhonemeMetricsAdmin(admin.ModelAdmin):
    list_display = ('patient', 'phoneme', 'mastery_level', 'is_mastered')
    list_filter = ('is_mastered', 'phoneme')

@admin.register(RepetitionMetrics)
class RepetitionMetricsAdmin(admin.ModelAdmin):
    list_display = ('patient', 'prompt', 'improvement_slope', 'stagnation_counter')

@admin.register(SpeechProgressSummary)
class SpeechProgressSummaryAdmin(admin.ModelAdmin):
    list_display = ('patient', 'date', 'overall_accuracy', 'session_count')
