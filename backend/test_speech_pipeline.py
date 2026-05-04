import os
import django
import json
import wave
import struct

os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'autism_care.settings')
django.setup()

from rest_framework.test import APIClient
from accounts.models import User
from patients.models import PatientProfile
from speech_therapy.models import SpeechTherapyPrompt, SpeechTherapySession
from rest_framework.authtoken.models import Token
from django.core.files.uploadedfile import SimpleUploadedFile

# 1. Create a silent .wav file in memory
def create_silent_wav():
    import io
    wav_io = io.BytesIO()
    with wave.open(wav_io, 'wb') as wav_file:
        wav_file.setnchannels(1)
        wav_file.setsampwidth(2)
        wav_file.setframerate(16000)
        # 1 second of silence
        for _ in range(16000):
            wav_file.writeframes(struct.pack('<h', 0))
    wav_io.seek(0)
    return wav_io.read()

def run_test():
    print("Finding patient...")
    patient = PatientProfile.objects.filter(is_approved=True).first()
    if not patient:
        print("No approved patient found.")
        return

    print(f"Patient found: {patient.user.full_name}")
    token, _ = Token.objects.get_or_create(user=patient.user)
    
    print("Creating session...")
    session = SpeechTherapySession.objects.create(patient=patient)
    
    print("Finding prompt...")
    prompt = SpeechTherapyPrompt.objects.first()
    if not prompt:
        prompt = SpeechTherapyPrompt.objects.create(text="Hello world", difficulty_level=1, phonemes=[])
    
    print(f"Testing analyze endpoint with prompt: '{prompt.text}'")
    
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION='Token ' + token.key)
    
    wav_data = create_silent_wav()
    audio_file = SimpleUploadedFile("test_audio.wav", wav_data, content_type="audio/wav")
    
    response = client.post(
        '/api/speech-therapy/attempt/analyze/',
        {
            'prompt_id': prompt.id,
            'session_id': session.id,
            'audio': audio_file
        },
        format='multipart'
    )
    
    print(f"Response Status: {response.status_code}")
    print("Response JSON:")
    print(json.dumps(response.json(), indent=2))

if __name__ == "__main__":
    run_test()
