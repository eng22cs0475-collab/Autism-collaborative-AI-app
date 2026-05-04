import os
import whisper  # type: ignore
import numpy as np  # type: ignore
from jiwer import wer  # type: ignore
from .phoneme_lookup import get_phonemes # type: ignore

class SpeechAnalyzer:
    """
    Analyzes speech for phoneme accuracy, stress, and confidence.
    """
    def __init__(self, model_size="base"):
        self.model = whisper.load_model(model_size)

    def transcribe(self, audio_path):
        """
        Transcribes audio and returns text and confidence-like metrics.
        """
        import re
        # Adding initial_prompt to heavily bias the model towards common English words
        # condition_on_previous_text=False helps stop the model from hallucinating loops
        result = self.model.transcribe(
            audio_path, 
            language="en", 
            initial_prompt="A child speaking basic English words.",
            condition_on_previous_text=False
        )
        
        text = result["text"].strip()
        # Force remove any weird non-English/accented characters that Whisper might hallucinate
        text = re.sub(r'[^\x00-\x7F]+', '', text).strip()
        
        return {
            "text": text,
            "segments": result["segments"]
        }

    def compare_phonemes(self, expected_text, spoken_text):
        """
        Compares expected vs spoken phonemes using Levenshtein distance.
        Returns accuracy_score, missing_phonemes, and substituted_phonemes.
        """
        import re
        expected_words = re.sub(r'[^\w\s]', '', expected_text.lower()).split()
        spoken_words = re.sub(r'[^\w\s]', '', spoken_text.lower()).split()
        
        expected_phonemes = []
        for word in expected_words:
            p = get_phonemes(word)
            if p: expected_phonemes.extend(p)
            else: expected_phonemes.extend(list(word)) # Fallback to using chars representing phonemes
            
        spoken_phonemes = []
        for word in spoken_words:
            p = get_phonemes(word)
            if p: spoken_phonemes.extend(p)
            else: spoken_phonemes.extend(list(word)) # Fallback

        if not expected_phonemes:
            return {
                "accuracy_score": 0,
                "missing_phonemes": [],
                "substituted_phonemes": {},
                "expected_phonemes": [],
                "spoken_phonemes": spoken_phonemes
            }

        # Levenshtein distance on phoneme sequences
        dist = self._levenshtein_distance(expected_phonemes, spoken_phonemes)
        
        # Simple accuracy score
        max_len = max(len(expected_phonemes), len(spoken_phonemes))
        accuracy = max(0, 100 * (1 - dist / max_len)) if max_len > 0 else 0
        
        # Analyze specific errors
        errors = self._analyze_phoneme_errors(expected_phonemes, spoken_phonemes)
        
        return {
            "accuracy_score": round(accuracy, 2),
            "missing_phonemes": errors["omissions"],
            "substituted_phonemes": errors["substitutions"],
            "expected_phonemes": expected_phonemes,
            "spoken_phonemes": spoken_phonemes
        }

    def detect_repetitions(self, text):
        """
        Detects repetitive speech patterns (single words and word pairs).
        """
        words = [w.lower().strip() for w in text.split() if w.strip()]
        if not words: return 0
        
        reps = 0
        # 1-gram (single word) repetitions
        for i in range(len(words) - 1):
            if words[i] == words[i+1]:
                reps += 1
        
        # 2-gram (phrase) repetitions (e.g., "I like I like")
        if len(words) >= 4:
            for i in range(len(words) - 3):
                if words[i:i+2] == words[i+2:i+4]: # type: ignore
                    reps += 1 # type: ignore
                    
        return reps

    def detect_stress_and_confidence(self, segments, transcribed_text="", audio_path=None):
        """
        Calculates clinical metrics including speed (WPM), pauses, and volume.
        """
        metrics = {
            "stress_flag": False, 
            "confidence_score": 0,
            "rhythm_variance": 0,
            "pause_count": 0,
            "hesitation_count": 0,
            "stamina_decay": 0,
            "wpm": 0,
            "repetition_count": 0,
            "avg_volume": 0
        }

        if not segments:
            return metrics
            
        avg_logprob = sum(s['avg_logprob'] for s in segments) / len(segments)
        confidence = np.exp(avg_logprob) * 100 
        
        # 1. Timing & Gaps
        durations = [s['end'] - s['start'] for s in segments]
        active_duration = sum(durations)
        rhythm_variance = np.std(durations) if len(durations) > 1 else 0
        
        pauses = []
        pause_count = 0
        hesitation_count = 0
        paused_segments = []
        hesitated_segments = []
        
        # Check initial gap (silence before first word)
        if segments:
            initial_gap = segments[0]['start']
            first_text = segments[0]['text'].strip()
            if initial_gap > 0.1:
                pauses.append(initial_gap)
                if initial_gap > 0.8:
                    pause_count += 1
                    paused_segments.append(first_text)
                elif initial_gap > 0.2:
                    hesitation_count += 1
                    hesitated_segments.append(first_text)

        for i in range(len(segments)-1):
            gap = segments[i+1]['start'] - segments[i]['end']
            next_text = segments[i+1]['text'].strip()
            if gap > 0.1:
                pauses.append(gap)
                if gap > 0.8: # Long clinical pause
                    pause_count += 1 # type: ignore
                    paused_segments.append(next_text)
                elif gap > 0.2: # Brief hesitation
                    hesitation_count += 1 # type: ignore
                    hesitated_segments.append(next_text)
        
        # 3. Stress Heuristic (Aggressive)
        stress_flag = False
        repetition_count = self.detect_repetitions(transcribed_text)
        
        # Clinical indicators of stress/anxiety:
        # - Frequent hesitations + repetitions
        # - High rhythm variance
        # - Extreme WPM
        if (hesitation_count > 2 and repetition_count > 0) or np.std(pauses or [0]) > 0.5:
            stress_flag = True

        # 4. Words Per Minute (WPM)
        # We use active duration primarily, but if segments are few, we check if text is long
        wpm = 0
        if active_duration > 0:
            word_count = len(transcribed_text.split())
            wpm = (word_count / active_duration) * 60


        # 6. Volume Detection (RMS Amplitude)
        avg_volume = 0
        if audio_path and os.path.exists(audio_path):
            try:
                from whisper.audio import load_audio # type: ignore
                # Whisper's load_audio uses ffmpeg to load audio as mono float32 at 16kHz
                data = load_audio(audio_path)
                if data.size > 0:
                    rms = np.sqrt(np.mean(np.square(data.astype(float))))
                    # For normalized float32 (-1 to 1), 0.1 is quite loud
                    # Scaling to 0-100 professionally
                    avg_volume = min(100, rms * 500) 
            except Exception as e:
                print(f"Volume calculation failed: {e}")

        return {
            "stress_flag": stress_flag,
            "confidence_score": round(confidence, 2),
            "rhythm_variance": round(float(rhythm_variance), 3), # type: ignore
            "pause_count": int(pause_count),
            "hesitation_count": hesitation_count,
            "paused_segments": paused_segments,
            "hesitated_segments": hesitated_segments,
            "stamina_decay": 0, # simplified
            "wpm": round(float(wpm), 1), # type: ignore
            "repetition_count": repetition_count,
            "avg_volume": round(float(avg_volume), 1) # type: ignore
        }

    def _levenshtein_distance(self, seq1, seq2):
        size_x = len(seq1) + 1
        size_y = len(seq2) + 1
        matrix = np.zeros ((size_x, size_y))
        for x in range(size_x):
            matrix [x, 0] = x
        for y in range(size_y):
            matrix [0, y] = y

        for x in range(1, size_x):
            for y in range(1, size_y):
                if seq1[x-1] == seq2[y-1]: # type: ignore
                    matrix [x,y] = min( # type: ignore
                        matrix[x-1, y] + 1, # type: ignore
                        matrix[x-1, y-1], # type: ignore
                        matrix[x, y-1] + 1 # type: ignore
                    ) # type: ignore
                else:
                    matrix [x,y] = min( # type: ignore
                        matrix[x-1,y] + 1, # type: ignore
                        matrix[x-1,y-1] + 1, # type: ignore
                        matrix[x,y-1] + 1 # type: ignore
                    ) # type: ignore
        return matrix[size_x - 1, size_y - 1] # type: ignore

    def _analyze_phoneme_errors(self, expected, spoken):
        # Very simple alignment check
        omissions = []
        substitutions = {}
        
        # This is a naive implementation; a real one would use the Levenshtein matrix to backtrace
        exp_set = set(expected)
        spk_set = set(spoken)
        
        omissions = list(exp_set - spk_set)
        
        return {
            "omissions": omissions,
            "substitutions": substitutions # placeholder for more complex alignment
        }
