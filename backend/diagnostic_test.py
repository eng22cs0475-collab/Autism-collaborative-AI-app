import os
import django
import sys

# Setup Django
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'autism_care.settings')
django.setup()

from django.urls import resolve
from django.test import Client
from accounts.models import User
from speech_therapy.models import SpeechTherapyPrompt, SpeechAttempt

def run_diagnostic():
    print("--- Diagnostic Started ---")
    try:
        user = User.objects.get(email='EPT777@patient.local')
        print(f"User: {user.email}, is_patient: {user.is_patient}")
        
        patient = getattr(user, 'patient_profile', None)
        print(f"Patient Profile ID: {patient.id if patient else 'None'}")
        if patient:
            print(f"Patient Approved: {patient.is_approved}")
        
        url = '/api/speech-therapy/prompt/next/'
        
        # Test with Client (full stack)
        client = Client()
        client.force_login(user)
        # Force JSON acceptance
        resp = client.get(url, HTTP_ACCEPT='application/json')
        print(f"Status Code: {resp.status_code}")
        print(f"Content Type: {resp.headers.get('Content-Type')}")
        
        try:
            data = resp.json()
            print(f"JSON Data: {data}")
        except:
            content = resp.content.decode()
            print(f"NOT JSON. Body (Start): {content[:500]}")
            
        # Test AdaptiveEngine directly
        from speech_therapy.utils.adaptive_engine import AdaptiveEngine
        print("\n--- Testing AdaptiveEngine ---")
        engine = AdaptiveEngine(patient)
        prompt = engine.get_next_prompt()
        print(f"Engine Prompt: {prompt.id if prompt else None} - {prompt.text if prompt else 'None'}")
        
    except Exception as e:
        print(f"ERROR during diagnostic: {e}")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    run_diagnostic()
