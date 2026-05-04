class FusionEngine:
    def __init__(self, face_weight=0.6, speech_weight=0.4):
        self.face_weight = face_weight
        self.speech_weight = speech_weight

    def evaluate(self, face_emotion, speech_emotion, face_conf=1.0, speech_conf=1.0):
        """
        Combines face emotion and speech emotion with weighted logic to find the 'fusion_emotion'.
        If one is missing or neutral, prefers the expressive one.
        """
        # Clean inputs
        face_emotion = face_emotion.lower() if face_emotion else "neutral"
        speech_emotion = speech_emotion.lower() if speech_emotion else "neutral"

        if face_emotion == "neutral" and speech_emotion != "neutral":
            return speech_emotion
            
        if speech_emotion == "neutral" and face_emotion != "neutral":
            return face_emotion
            
        if face_emotion == speech_emotion:
            return face_emotion
            
        # If they disagree and neither is neutral, use weighted confidence
        # DeepFace gives 0-100 conf, NLP gives 0.0-1.0 score. Normalizing for heuristic:
        norm_face_conf = (face_conf / 100.0) if face_conf > 1.0 else face_conf
        norm_speech_conf = speech_conf # Usually 0.0 to 1.0 from HuggingFace

        face_score = norm_face_conf * self.face_weight
        speech_score = norm_speech_conf * self.speech_weight

        if face_score >= speech_score:
            return face_emotion
        else:
            return speech_emotion

class EmotionMatchingEngine:
    def __init__(self, confidence_threshold=40):
        self.threshold = confidence_threshold

    def compare(self, detected_emotion, expected_emotion, confidence):
        """
        Implementation of Task 7: Emotion Matching
        """
        if not detected_emotion or not expected_emotion:
            return "mismatch"

        if detected_emotion.lower() == expected_emotion.lower():
            if confidence >= self.threshold:
                return "match"
            else:
                return "weak"
        else:
            return "mismatch"

class FeedbackEngine:
    def get_feedback(self, match_status):
        """
        Implementation of Task 8: Decision & Feedback
        """
        if match_status == "match":
            return "Great job! 😊"
        elif match_status == "weak":
            return "Try showing it more clearly"
        else:
            return "Try again, you can do it!"

class RegulationEngine:
    def __init__(self):
        self.negative_count = 0
        self.trigger_threshold = 10 # Increase to 10 frames to prevent 'glare flickering' from triggering regulation ui

    def evaluate(self, detected_emotion):
        """
        Implementation of Task 9: Regulation Engine
        """
        if detected_emotion in ['angry', 'sad', 'fear']:
            self.negative_count += 1
        else:
            self.negative_count = 0

        if self.negative_count >= self.trigger_threshold:
            return {
                "trigger_regulation": True,
                "message": "It's okay to feel this way. Let's take a deep breath together.",
                "instruction": "Breathe in... 1, 2, 3... Breathe out... 1, 2, 3..."
            }
        
        return {"trigger_regulation": False}
