import logging

logger = logging.getLogger(__name__)

class NLPEmotionDetector:
    def __init__(self):
        self.pipeline = None
        self.fallback_mode = False
        try:
            from transformers import pipeline
            print("Loading HuggingFace emotion classification model... (this may take a moment)")
            # j-hartmann model is quite small and fast for english emotion classification
            self.pipeline = pipeline("text-classification", model="j-hartmann/emotion-english-distilroberta-base")
            print("NLP Model loaded successfully.")
        except Exception as e:
            print(f"Failed to load HuggingFace transformers. Using heuristic fallback: {e}")
            self.fallback_mode = True

    def detect_emotion(self, text):
        """
        Takes raw string text, infers the basic emotion.
        Returns: { 'emotion': 'happy', 'score': 0.95 }
        """
        if not text:
            return [{"label": "neutral", "score": 1.0}]

        if self.fallback_mode or not self.pipeline:
            return self._heuristic_fallback(text)

        try:
            # We use top_k=None to get EVERY emotion score (the full spectrum)
            spectrum = self.pipeline(text, top_k=None)
            return spectrum[0] if isinstance(spectrum[0], list) else spectrum
        except Exception as e:
            logger.error(f"NLP error during inference: {e}")
            return self._heuristic_fallback(text)

    def _heuristic_fallback(self, text):
        """A simple fallback keyword matcher reflecting the label structure"""
        t = text.lower()
        if any(w in t for w in ["happy", "great", "good", "love", "smile", "joy"]):
            return {"label": "joy", "score": 0.8}
        if any(w in t for w in ["sad", "cry", "bad", "terrible", "upset", "miss"]):
            return {"label": "sadness", "score": 0.8}
        if any(w in t for w in ["angry", "mad", "hate", "frustrated"]):
            return {"label": "anger", "score": 0.8}
        if any(w in t for w in ["wow", "omg", "shocked", "surprised", "whoa"]):
            return {"label": "surprise", "score": 0.8}
        if any(w in t for w in ["scared", "fear", "afraid", "terrified", "spooky"]):
            return {"label": "fear", "score": 0.8}
        if any(w in t for w in ["gross", "disgusting", "yuck", "ew"]):
            return {"label": "disgust", "score": 0.8}
        return {"label": "neutral", "score": 1.0}
