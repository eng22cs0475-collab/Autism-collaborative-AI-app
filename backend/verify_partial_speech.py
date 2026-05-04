
import os
import django
import sys

# Setup Django environment
sys.path.append(r"d:\AI Autism care platform\backend")
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "autism_care.settings")
django.setup()

from speech_therapy.views import SpeechAttemptViewSet
from speech_therapy.models import SpeechTherapyPrompt, SpeechAttempt

def test_partial_feedback():
    viewset = SpeechAttemptViewSet()
    
    # Mock data
    prompt = SpeechTherapyPrompt(text="The quick brown fox jumps over the lazy dog", difficulty_level=2)
    attempt = SpeechAttempt(spoken_text="The quick brown fox", prompt=prompt, accuracy_score=50)
    
    metrics = {
        'pause_count': 0,
        'hesitation_count': 0,
        'avg_volume': 50,
        'wpm': 40
    }
    
    comparison = {
        'accuracy_score': 50,
        'expected_phonemes': ['DH', 'AH', 'K', 'W', 'IH', 'K', 'B', 'R', 'AW', 'N', 'F', 'AA', 'K', 'S'],
        'spoken_phonemes': ['DH', 'AH', 'K', 'W', 'IH', 'K', 'B', 'R', 'AW', 'N']
    }
    
    feedback = viewset._generate_feedback(attempt, comparison=comparison, metrics=metrics)
    
    print(f"Target: {prompt.text}")
    print(f"Spoken: {attempt.spoken_text}")
    print(f"Feedback: {feedback['feedback']}")
    
    if "complete" in feedback['feedback'].lower():
        print("SUCCESS: Incomplete speech detected and feedback provided.")
    else:
        print("FAILURE: Incomplete speech NOT detected or wrong feedback.")

def test_multiple_pause_feedback():
    viewset = SpeechAttemptViewSet()
    
    # Mock data with multiple pauses
    prompt = SpeechTherapyPrompt(text="The quick brown fox jumps over the lazy dog", difficulty_level=2)
    attempt = SpeechAttempt(spoken_text="The quick brown fox", prompt=prompt, accuracy_score=50)
    
    metrics = {
        'pause_count': 2,
        'hesitation_count': 0,
        'avg_volume': 50,
        'wpm': 40,
        'paused_segments': ['quick', 'brown']
    }
    
    comparison = {
        'accuracy_score': 50,
        'expected_phonemes': ['DH', 'AH', 'K', 'W', 'IH', 'K', 'B', 'R', 'AW', 'N', 'F', 'AA', 'K', 'S'],
        'spoken_phonemes': ['DH', 'AH', 'K', 'W', 'IH', 'K', 'B', 'R', 'AW', 'N']
    }
    
    feedback = viewset._generate_feedback(attempt, comparison=comparison, metrics=metrics)
    
    print(f"Target: {prompt.text}")
    print(f"Paused Segments: {metrics['paused_segments']}")
    print(f"Feedback: {feedback['feedback']}")
    
    if all(word in feedback['feedback'] for word in metrics['paused_segments']):
        print("SUCCESS: Multiple pauses detected and all mentioned in feedback.")
    else:
        print("FAILURE: Not all pauses mentioned in feedback.")

if __name__ == "__main__":
    try:
        print("--- Testing Partial Feedback ---")
        test_partial_feedback()
        print("\n--- Testing Multiple Pause Feedback ---")
        test_multiple_pause_feedback()
    except Exception as e:
        print(f"Test failed with error: {e}")
