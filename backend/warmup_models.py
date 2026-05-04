import os
import sys
from transformers import pipeline # type: ignore
from dotenv import load_dotenv

load_dotenv()

def warmup():
    print("--- Starting AI Model Warm-up (Pre-caching weights) ---")
    
    # 1. Vision Emotion Model (dima806/facial_emotions_image_detection ~300MB)
    print("\n1/2: Preparing Vision Emotion Engine (dima806/ViT FER)...")
    try:
        vision_pipe = pipeline("image-classification", model="dima806/facial_emotions_image_detection")
        print("[OK] Vision Emotion weights ready.")
    except Exception as e:
        print(f"[FAIL] Vision Warm-up Failed: {e}")

    # 2. Audio Emotion Model (HuBERT ~1.2GB)
    print("\n2/2: Preparing Audio Emotion Engine (HuBERT SER)...")
    try:
        # Avoid loading full pipeline if just warming up weights to save RAM
        audio_pipe = pipeline("audio-classification", model="superb/hubert-large-superb-er")
        print("[OK] Audio Emotion weights ready.")
    except Exception as e:
        print(f"[FAIL] Audio Warm-up Failed: {e}")

    print("\n--- Warm-up Complete: AI Models are now cached locally ---")

if __name__ == "__main__":
    warmup()
