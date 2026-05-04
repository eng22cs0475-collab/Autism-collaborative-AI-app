from django.db import models # type: ignore
from django.conf import settings # type: ignore

class Scenario(models.Model):
    prompt_text = models.CharField(max_length=255)
    expected_emotion = models.CharField(max_length=50)
    difficulty_level = models.IntegerField(default=1)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.prompt_text} ({self.expected_emotion})"

class EmotionSession(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='emotion_recognition_sessions', null=True, blank=True)
    mode = models.CharField(max_length=50, choices=[('scenario', 'Scenario Mode'), ('imitation', 'Imitation Mode')])
    start_time = models.DateTimeField(auto_now_add=True)
    end_time = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"Session {self.id} - {self.user.username} ({self.mode})"

class EmotionEvent(models.Model):
    session = models.ForeignKey(EmotionSession, on_delete=models.CASCADE, related_name='events')
    scenario = models.ForeignKey(Scenario, on_delete=models.SET_NULL, null=True, blank=True)
    detected_emotion = models.CharField(max_length=50) # Face emotion
    confidence = models.FloatField()
    speech_text = models.TextField(null=True, blank=True)
    speech_emotion = models.CharField(max_length=50, null=True, blank=True)
    fusion_emotion = models.CharField(max_length=50, null=True, blank=True)
    match_status = models.CharField(max_length=20, choices=[('match', 'Match'), ('weak', 'Weak'), ('mismatch', 'Mismatch')])
    
    # Acoustic Features
    duration_seconds = models.FloatField(null=True, blank=True)
    pauses_count = models.IntegerField(null=True, blank=True)
    wpm = models.FloatField(null=True, blank=True)
    loudness_dbfs = models.FloatField(null=True, blank=True)
    transcript_repetitions = models.IntegerField(null=True, blank=True)
    
    # Behavioral Alerts (New)
    eye_contact_alerts = models.IntegerField(default=0)
    attention_alerts = models.IntegerField(default=0)
    calmness_alerts = models.IntegerField(default=0)

    timestamp = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        expected = self.scenario.expected_emotion if self.scenario else "None"
        return f"Event: {expected} -> {self.detected_emotion} ({self.match_status})"

class EmotionSummary(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='emotion_summaries', null=True, blank=True)
    session = models.OneToOneField(EmotionSession, on_delete=models.CASCADE, related_name='summary')
    dominant_emotion = models.CharField(max_length=50)
    stability_score = models.FloatField()
    fusion_accuracy = models.FloatField(null=True, blank=True)
    negative_emotion_count = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Summary for {self.user.username} - Session {self.session.id}"
