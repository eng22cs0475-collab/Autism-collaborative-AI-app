
import os
import django
import sys
import json

# Setup Django environment
sys.path.append(r"d:\AI Autism care platform\backend")
os.environ.setdefault("DJANGO_SETTINGS_MODULE", "autism_care.settings")
django.setup()

from speech_therapy.models import SpeechTherapyPrompt
from speech_therapy.utils.llm_service import LLMService

def test_grammar_analysis():
    llm = LLMService()
    text = "The quick brown fox jumps over the lazy dog."
    print(f"Testing text: {text}")
    
    analysis = llm.analyze_grammar(text)
    
    if analysis and "grammar_breakdown" in analysis:
        print("SUCCESS: Grammar analysis returned expected structure.")
        print(json.dumps(analysis, indent=2))
        
        # Verify some common categories
        categories = [item['type'] for item in analysis['grammar_breakdown']]
        print(f"Detected categories: {set(categories)}")
        
        if any("Verb" in c for c in categories) and "Noun" in categories:
            print("SUCCESS: Nouns and Verbs detected.")
        else:
            print("WARNING: Nouns or Verbs missing from analysis.")
    else:
        print("FAILURE: Grammar analysis failed or returned invalid structure.")

if __name__ == "__main__":
    try:
        test_grammar_analysis()
    except Exception as e:
        print(f"Test failed with error: {e}")
