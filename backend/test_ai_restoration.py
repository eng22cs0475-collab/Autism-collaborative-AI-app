import os
import sys

# Ensure backend folder is in path
sys.path.append(os.getcwd())

print("--- AI BRAIN VERIFICATION ---")

try:
    import torch
    import transformers
    from PIL import Image
    print(f"1. Core Libraries: OK (Torch {torch.__version__}, Transformers {transformers.__version__})")
except ImportError as e:
    print(f"1. Core Libraries: FAILED ({e})")
    sys.exit(1)

try:
    # Set Django Settings for standalone script
    os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')
    import django
    django.setup()
    
    from emotion_recognition.utils.llm_fusion import EmotionFusionController
    controller = EmotionFusionController()
    print("2. Fusion Controller Initialization: OK")
except Exception as e:
    print(f"2. Fusion Controller Initialization: FAILED ({e})")
    import traceback
    traceback.print_exc()

print("--- DIAGNOSTIC COMPLETE ---")
