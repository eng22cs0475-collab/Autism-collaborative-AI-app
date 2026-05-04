
import os
import django

# Set up Django environment
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'autism_care.settings')
django.setup()

from speech_therapy.utils.llm_service import LLMService
from patients.models import PatientProfile
from accounts.models import User

def test_llm():
    try:
        user = User.objects.get(email='EPT777@patient.local')
        patient = user.patient_profile
        print(f"Testing for patient: {patient}")
        
        llm = LLMService()
        print("Starting content generation...")
        prompts = llm.generate_level_content(difficulty_level=1, count=3)
        print(f"Success! Generated {len(prompts)} prompts.")
        for p in prompts:
            print(f"- {p.text} ({p.visual_cue_icon})")
    except Exception as e:
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    test_llm()
