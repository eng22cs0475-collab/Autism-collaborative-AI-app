import os
import django

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'autism_care.settings')
django.setup()

from emotion_recognition.models import Scenario

scenarios = [
    {"prompt": "Show me a happy face", "emotion": "happy", "level": 1},
    {"prompt": "If someone takes your toy, how do you feel?", "emotion": "angry", "level": 2},
    {"prompt": "You got a gift! Show your reaction", "emotion": "surprise", "level": 1},
    {"prompt": "Show me a sad face", "emotion": "sad", "level": 1},
    {"prompt": "How do you feel when you see a big scary dog?", "emotion": "fear", "level": 2},
]

for s in scenarios:
    Scenario.objects.get_or_create(
        prompt_text=s["prompt"],
        expected_emotion=s["emotion"],
        difficulty_level=s["level"]
    )

print(f"Successfully populated {len(scenarios)} scenarios.")
