class AudioEmotionDetector:
    def __init__(self):
        self.model_name = "superb/hubert-large-superb-er"
        self.pipeline = None
        try:
            from transformers import pipeline
            import torch
            print(f"Loading HuBERT SER model: {self.model_name}...")
            self.pipeline = pipeline("audio-classification", model=self.model_name)
            print("HuBERT SER Model loaded successfully.")
        except Exception as e:
            print(f"Failed to load HuBERT model / Libraries missing: {e}")

    def predict_emotion(self, audio_path):
        """
        Predicts emotion from an audio file (WAV).
        Returns a 5D probability vector: [happy, sad, angry, fear, normal]
        """
        if not self.pipeline or not audio_path:
            return {"happy": 0.2, "sad": 0.2, "angry": 0.2, "fear": 0.2, "normal": 0.2}

        try:
            # 1. Inference
            results = self.pipeline(audio_path)
            
            # 2. Standard Label Normalization (Step 4 of Workflow)
            # hubert-large-superb-er labels: ['neu', 'hap', 'ang', 'sad']
            probs = {"happy": 0.0, "sad": 0.0, "angry": 0.0, "fear": 0.0, "normal": 0.0}
            
            for res in results:
                label = res['label'].lower()
                score = res['score']
                
                if label in ['hap', 'happy']: probs['happy'] = score
                elif label in ['sad', 'sadness']: probs['sad'] = score
                elif label in ['ang', 'angry', 'anger']: probs['angry'] = score
                elif label in ['fear', 'scared']: probs['fear'] = score
                elif label in ['neu', 'neutral']: probs['normal'] = score
                
            # Normalize to ensure sum = 1.0 (some models might not have all labels)
            total = sum(probs.values())
            if total > 0:
                probs = {k: v/total for k, v in probs.items()}
            else:
                # Default to Normal clinical baseline if no clear signals
                probs["normal"] = 1.0
                
            return probs
        except Exception as e:
            print(f"Audio Inference Error: {e}")
            return {"happy": 0.2, "sad": 0.2, "angry": 0.2, "fear": 0.2, "normal": 0.2}
