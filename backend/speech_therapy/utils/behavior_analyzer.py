import os
import numpy as np # type: ignore
import librosa # type: ignore
import joblib # type: ignore

class BehaviorAnalyzer:
    """
    Loads parallel ML models trained on Kaggle's autism-audio dataset 
    to extract clinical/behavioral insights from vocal recordings.
    """
    def __init__(self):
        self.model = None
        self.scaler = None
        self._load_models()

    def _load_models(self):
        try:
            # Models are expected to be in the same folder as this util
            base_dir = os.path.dirname(os.path.abspath(__file__))
            model_path = os.path.join(base_dir, 'models', 'behavior_clf.pkl')
            scaler_path = os.path.join(base_dir, 'models', 'behavior_scaler.pkl')
            
            if os.path.exists(model_path) and os.path.exists(scaler_path):
                self.model = joblib.load(model_path)
                self.scaler = joblib.load(scaler_path)
            else:
                print("Behavior models not found. Ensure Phase 1 scripts ran successfully.")
        except Exception as e:
            print(f"Failed to load behavior models: {e}")

    def _extract_features(self, file_path):
        """
        Exact same extraction logic used during training.
        """
        try:
            y, sr = librosa.load(file_path, sr=16000)
            mfccs = librosa.feature.mfcc(y=y, sr=sr, n_mfcc=13)
            mfcc_mean = np.mean(mfccs.T, axis=0)
            
            cent = librosa.feature.spectral_centroid(y=y, sr=sr)
            cent_mean = np.mean(cent)
            
            zcr = librosa.feature.zero_crossing_rate(y)
            zcr_mean = np.mean(zcr)
            
            return np.hstack((mfcc_mean, cent_mean, zcr_mean))
        except Exception as e:
            print(f"Behavior Feature Extraction failed: {e}")
            return None

    def analyze_behavior(self, audio_path):
        """
        Predicts behavioral state. Returns dictionary of insights.
        """
        if not self.model or not self.scaler:
            return {"error": "Models not loaded"}
            
        features = self._extract_features(audio_path)
        if features is None:
            return {"error": "Could not extract features"}
            
        try:
            # Scale and predict
            X = self.scaler.transform([features])
            prediction = self.model.predict(X)[0]
            
            # If the model has class probabilities (RandomForest does)
            probs = self.model.predict_proba(X)[0]
            confidence = float(np.max(probs))
            
            # Map the raw Kaggle folder label to clinical insight
            # The Kaggle dataset folders were named "AUTISM" and "NORMAL"
            is_distressed = "autism" in prediction.lower()
            
            return {
                "behavior_class": prediction,
                "confidence_score": round(confidence * 100, 1), # type: ignore
                "is_distressed": is_distressed,
                "meltdown_risk_score": round(confidence * 100, 1) if is_distressed else 0 # type: ignore
            }
        except Exception as e:
            print(f"Behavior Prediction failed: {e}")
            return {"error": str(e)}
