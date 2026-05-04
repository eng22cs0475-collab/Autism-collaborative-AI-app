import os
import sys
import torch
import numpy as np

# Mocking environment for standalone test
os.environ.setdefault('DJANGO_SETTINGS_MODULE', 'core.settings')

print("--- DEEP AI INFERENCE TEST ---")

try:
    from transformers import pipeline
    print("1. Transformers Library: OK")
except ImportError:
    print("1. Transformers Library: MISSING")
    sys.exit(1)

# Test Vision Model Loading
print("2. Testing Vision Model (nateraw/fer) Loading (This may take a minute)...")
try:
    vision_pipe = pipeline("image-classification", model="nateraw/fer")
    print("   Vision Model: LOADED ✓")
except Exception as e:
    print(f"   Vision Model: FAILED ({e})")

# Test Audio Model Loading
print("3. Testing Audio Model (superb/hubert-large-superb-er) Loading (This may take a minute)...")
try:
    audio_pipe = pipeline("audio-classification", model="superb/hubert-large-superb-er")
    print("   Audio Model: LOADED ✓")
except Exception as e:
    print(f"   Audio Model: FAILED ({e})")

print("--- DIAGNOSTIC COMPLETE ---")
