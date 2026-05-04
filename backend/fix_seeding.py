import os
import django
import json
from datetime import datetime, timedelta

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'autism_care.settings')
django.setup()

from django.contrib.auth import get_user_model
from parents.models import ProgressReport
from patients.models import PatientProfile

User = get_user_model()

# Targets
PATIENT_USERNAME = "EPT555@patient.local"
CATEGORIES = ['speech', 'emotion', 'social_tracker', 'social_story', 'games', 'quiz', 'study']

def seed():
    try:
        user = User.objects.get(username=PATIENT_USERNAME)
        print(f"Seeding for user: {user.username} (ID: {user.id})")
        
        # Clear old reports for this user
        deleted = ProgressReport.objects.filter(user=user).delete()
        print(f"Deleted {deleted[0]} old reports.")

        for cat in CATEGORIES:
            data = {
                "overall_score": 75 if cat != 'speech' else 88,
                "trend": "improving" if cat in ['speech', 'games'] else "stable",
                "strengths": ["Strong pattern matching" if cat == 'games' else "Vocabulary building"],
                "weaknesses": ["Eye contact in social settings"],
                "labels": ["Week 1", "Week 2", "Week 3", "Week 4"],
                "scores": [60, 65, 72, 75] if cat != 'speech' else [70, 78, 82, 88],
                "details": f"Patient demonstrates significant resilience in {cat}. The latest assessments show a 10% gain in engagement.",
                "alert": "Speech fluency is above 85%." if cat == 'speech' else None
            }
            
            ProgressReport.objects.create(
                user=user,
                category=cat,
                data=data,
                feedback="Puja is doing wonderfully. I've noticed she's more vocal during our sessions. Let's keep the daily 15-minute story sessions going!",
                is_dummy=True
            )
            print(f"Created report for {cat}")

        print("--- Seeding Complete ---")
    except User.DoesNotExist:
        print(f"Error: User with username '{PATIENT_USERNAME}' not found.")
    except Exception as e:
        print(f"Error seeding: {e}")

if __name__ == "__main__":
    seed()
