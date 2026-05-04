from django.db import models
from django.conf import settings

class ParentProfile(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='parent_profile')
    parent_id = models.CharField(max_length=50, unique=True, null=True, blank=True)
    child_name = models.CharField(max_length=100, null=True, blank=True)
    autism_stage = models.CharField(max_length=100, null=True, blank=True)
    supervising_doctor = models.CharField(max_length=100, null=True, blank=True)
    hospital = models.CharField(max_length=200, null=True, blank=True)
    city = models.CharField(max_length=100, null=True, blank=True)
    phone_number = models.CharField(max_length=20, null=True, blank=True)
    address = models.TextField(blank=True, null=True)
    age = models.IntegerField(null=True, blank=True)
    profession = models.CharField(max_length=150, null=True, blank=True)
    profile_picture = models.ImageField(upload_to='profile_pics/', null=True, blank=True)
    date_of_birth = models.DateField(null=True, blank=True)
    is_approved = models.BooleanField(default=False)

    def __str__(self):
        return f"Parent: {self.user.username}"


class ChildTask(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='child_tasks')
    text = models.TextField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['created_at']

    def __str__(self):
        return f"{self.user.username}: {self.text[:40]}"


class ProgressReport(models.Model):
    REPORT_CATEGORIES = [
        ('speech', 'Speech Therapy'),
        ('emotion', 'Emotion Recognition'),
        ('social_tracker', 'Social Interaction Tracker'),
        ('social_story', 'Social Story Builder'),
        ('games', 'Games'),
        ('quiz', 'Quiz'),
        ('study', 'Study Progress Tracker'),
    ]

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='progress_reports')
    category = models.CharField(max_length=50, choices=REPORT_CATEGORIES)
    data = models.JSONField(help_text="JSON data for charts and metrics")
    feedback = models.TextField()
    is_dummy = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user.username} - {self.get_category_display()} ({self.created_at.date()})"


class ParentFeedback(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='parent_feedbacks')
    overall_rating = models.IntegerField(help_text="1-5 star rating")
    module_ratings = models.JSONField(default=dict, help_text="Per-module star ratings e.g. {'speech': 4, 'emotion': 3}")
    feature_satisfaction = models.JSONField(default=list, help_text="List of satisfied features")
    comments = models.TextField(blank=True)
    suggestions = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.user.username} - {self.overall_rating}★ ({self.created_at.date()})"
