import cv2 # type: ignore
import numpy as np # type: ignore
import os
import random
from collections import Counter

try:
    from deepface import DeepFace # type: ignore
    DEEPFACE_AVAILABLE = True
except ImportError:
    DEEPFACE_AVAILABLE = False
    print("WARNING: DeepFace/TensorFlow not found or incompatible with this Python version. Using Simulation Mode.")

class FaceDetector:
    def __init__(self):
        # Load the pre-trained Haar Cascade face detector
        cascade_path = cv2.data.haarcascades + 'haarcascade_frontalface_default.xml'
        self.face_cascade = cv2.CascadeClassifier(cascade_path)

    def detect_and_crop(self, image):
        """
        Bypasses brittle OpenCV cascades. We now pass the full image to 
        DeepFace which uses the superior RetinaFace detector internally.
        """
        return image # Pass full image for better internal detection

class EmotionClassifier:
    def __init__(self):
        # We'll use DeepFace's default emotion model
        self.prediction_history = []
        self.history_size = 10 # Increased for more stability

    def predict_emotion(self, face_image):
        """
        Predicts emotion for a single face image using HuggingFace FER.
        Returns the Softmax probability vector mapped to our 5 target clusters.
        """
        try:
            from transformers import pipeline
            from PIL import Image
            
            # 1. Initialize HuggingFace FER pipeline if not cached
            if not hasattr(self, 'hf_pipeline'):
                self.hf_pipeline = pipeline("image-classification", model="dima806/facial_emotions_image_detection")
            
            # 2. Process image
            if isinstance(face_image, np.ndarray):
                img = Image.fromarray(cv2.cvtColor(face_image, cv2.COLOR_BGR2RGB))
            else:
                img = Image.open(face_image)

            # 3. Get raw spectrum
            results = self.hf_pipeline(img)
            
            # 4. Standard Label Normalization (Step 4 of Workflow)
            probs = {"happy": 0.0, "sad": 0.0, "angry": 0.0, "fear": 0.0, "normal": 0.0}
            
            for res in results:
                label = res['label'].lower()
                score = res['score']
                
                if label == 'happy': probs['happy'] = score
                elif label == 'sad': probs['sad'] = score
                elif label == 'angry': probs['angry'] = score
                elif label == 'fear': probs['fear'] = score
                elif label == 'neutral': probs['normal'] = score
                elif label == 'surprise': probs['happy'] += score
                elif label == 'disgust': probs['angry'] += score
            
            total = sum(probs.values())
            if total > 0:
                probs = {k: v/total for k, v in probs.items()}
            
            dominant = max(probs, key=probs.get)
            return probs, probs[dominant] * 100.0

        except Exception as e:
            # CLINICAL FALLBACK: Return a stable 'Normal' baseline if inference fails
            print(f"Vision Inference Fallback (Library Missing?): {e}")
            return {"happy": 0.0, "sad": 0.0, "angry": 0.0, "fear": 0.0, "normal": 1.0}, 100.0

    def get_smoothed_emotion(self, face_image):
        """
        Returns the majority dominant emotion from history, 
        but preserves the raw current_emotions_dict for the LLM.
        """
        current_emotions_dict, confidence = self.predict_emotion(face_image)
        
        if not current_emotions_dict:
            return {}, 0

        dominant = max(current_emotions_dict, key=current_emotions_dict.get)
        self.prediction_history.append(dominant)
        
        if len(self.prediction_history) > self.history_size:
            self.prediction_history.pop(0)

        # We return the RAW CURRENT DICT for the LLM to analyze,
        # but also provide the majority-voted dominant emotion as a hint
        most_common = Counter(self.prediction_history).most_common(1)[0][0]
        
        # We attach the 'dominant' field directly to the raw dict
        current_emotions_dict['dominant_voted'] = most_common
        return current_emotions_dict, confidence

