from django.db import models
from django.conf import settings
from patients.models import PatientProfile

class SpeechTherapyPrompt(models.Model):
    """
    Target word or phrase for therapy.
    """
    text = models.CharField(max_length=255)
    phonemes = models.JSONField(help_text="Expected phoneme sequence from CMUdict")
    difficulty_level = models.IntegerField(default=1)  # 1-5
    visual_cue_icon = models.CharField(max_length=50, blank=True)
    is_ai_generated = models.BooleanField(default=False)
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return self.text

class SpeechTherapySession(models.Model):
    """
    A single therapy session tracking high-level progress.
    """
    patient = models.ForeignKey(PatientProfile, on_delete=models.CASCADE, related_name='speech_sessions_new')
    start_time = models.DateTimeField(auto_now_add=True)
    end_time = models.DateTimeField(null=True, blank=True)
    
    # Aggregated metrics for the session
    total_attempts = models.IntegerField(default=0)
    avg_accuracy = models.FloatField(default=0.0)
    phoneme_mastery_rate = models.FloatField(default=0.0)
    improvement_rate = models.FloatField(default=0.0)
    stress_events = models.IntegerField(default=0)

    def __str__(self):
        return f"Session {self.id} - {self.patient.user.username}"

class SpeechAttempt(models.Model):
    """
    Detailed results for a single speech recording.
    """
    session = models.ForeignKey(SpeechTherapySession, on_delete=models.CASCADE, related_name='attempts')
    prompt = models.ForeignKey(SpeechTherapyPrompt, on_delete=models.CASCADE)
    
    spoken_text = models.CharField(max_length=255, blank=True)
    repetition_index = models.IntegerField(default=1)
    
    # Clinical Metrics
    accuracy_score = models.FloatField(null=True, blank=True)  # 0-100 (Null if skipped)
    is_skipped = models.BooleanField(default=False)
    phoneme_stability_score = models.FloatField(default=0.0)
    confidence_score = models.FloatField(default=0.0)
    stress_flag = models.BooleanField(default=False)
    
    # Error Analysis
    phoneme_errors = models.JSONField(default=dict, help_text="Substitution/Omission data")
    
    # Behavioral Insights (From ML Audio Model)
    behavioral_insights = models.JSONField(default=dict, blank=True, help_text="Insights from multimodal audio model (e.g. distress/stimming)")
    
    # AI Feedback Output (For Progress Report generation)
    llm_feedback = models.TextField(blank=True, help_text="The detailed LLM narrative generated.")
    super_tip = models.TextField(blank=True, help_text="The short focus action (Super Tip).")
    clinical_alerts = models.JSONField(default=list, blank=True, help_text="The clinical red boxes/alerts triggered.")
    
    duration = models.FloatField(default=0.0)
    avg_volume = models.FloatField(default=0.0)
    audio_path = models.CharField(max_length=500, blank=True)
    timestamp = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Attempt {self.id} - {self.prompt.text} ({self.accuracy_score}%)"

class PhonemeMetrics(models.Model):
    """
    Long-term tracking for specific phonemes mastery.
    """
    patient = models.ForeignKey(PatientProfile, on_delete=models.CASCADE)
    phoneme = models.CharField(max_length=10)
    accuracy_trend = models.JSONField(default=list, help_text="Last 10 accuracy scores")
    mastery_level = models.FloatField(default=0.0)
    is_mastered = models.BooleanField(default=False)
    last_updated = models.DateTimeField(auto_now=True)

    class Meta:
        verbose_name_plural = "Phoneme metrics"

class RepetitionMetrics(models.Model):
    """
    Tracks stagnation and improvement slope for specific prompts.
    """
    patient = models.ForeignKey(PatientProfile, on_delete=models.CASCADE)
    prompt = models.ForeignKey(SpeechTherapyPrompt, on_delete=models.CASCADE)
    improvement_slope = models.FloatField(default=0.0)
    stagnation_counter = models.IntegerField(default=0)
    
    class Meta:
        verbose_name_plural = "Repetition metrics"

class SpeechProgressSummary(models.Model):
    """
    Daily/Weekly rolled-up progress for parent/doctor dashboards.
    """
    patient = models.ForeignKey(PatientProfile, on_delete=models.CASCADE)
    date = models.DateField(auto_now_add=True)
    overall_accuracy = models.FloatField()
    mastered_phonemes_count = models.IntegerField()
    session_count = models.IntegerField()
    recommendation = models.TextField(blank=True)
