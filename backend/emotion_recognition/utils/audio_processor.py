import base64
import os
import tempfile
try:
    import speech_recognition as sr
    SR_AVAILABLE = True
except ImportError:
    sr = None
    SR_AVAILABLE = False
    print("WARNING: speech_recognition not installed. Audio transcription will be disabled.")

try:
    from pydub import AudioSegment
    from pydub.silence import split_on_silence
    PYDUB_AVAILABLE = True
except ImportError:
    AudioSegment = None
    PYDUB_AVAILABLE = False
    print("WARNING: pydub not installed. Audio processing will be disabled.")

class AudioProcessor:
    def __init__(self):
        self.recognizer = sr.Recognizer() if SR_AVAILABLE else None

    def process_b64_audio(self, audio_b64):
        """
        Decodes base64 webm/ogg audio, converts it to WAV, and transcribes it using Google's free Speech Recognition.
        Also calculates acoustic properties: duration, pauses, wpm, loudness, and repetitions.
        Returns a tuple: (transcript, stats_dict)
        """
        stats = {
            "duration_seconds": 0.0,
            "pauses_count": 0,
            "wpm": 0.0,
            "loudness_dbfs": 0.0,
            "transcript_repetitions": 0
        }

        if not audio_b64:
            return "", stats

        # If audio libraries are unavailable, return empty stats gracefully
        if not PYDUB_AVAILABLE:
            print("pydub unavailable - skipping audio processing")
            return "", stats
        if "," in audio_b64:
            header, encoded = audio_b64.split(",", 1)
        else:
            encoded = audio_b64

        try:
            audio_data = base64.b64decode(encoded)
        except Exception as e:
            print(f"Base64 Decode Error: {e}")
            return "", stats

        # Use a temporary file to save the original binary audio data
        with tempfile.NamedTemporaryFile(delete=False, suffix=".webm") as temp_webm:
            temp_webm.write(audio_data)
            temp_webm_path = temp_webm.name

        temp_wav_path = temp_webm_path + ".wav"

        transcript = ""
        try:
            # Convert WebM to WAV using pydub
            audio = AudioSegment.from_file(temp_webm_path)
            audio.export(temp_wav_path, format="wav")

            # Calculate Acoustic Stats
            stats["duration_seconds"] = len(audio) / 1000.0
            stats["loudness_dbfs"] = audio.dBFS

            # Detect Pauses (silence > 500ms)
            silence_thresh = audio.dBFS - 16 if audio.dBFS > -50 else -60
            chunks = split_on_silence(audio, min_silence_len=500, silence_thresh=silence_thresh)
            stats["pauses_count"] = max(0, len(chunks) - 1)

            # Perform Speech Recognition (only if available)
            if SR_AVAILABLE and self.recognizer:
                with sr.AudioFile(temp_wav_path) as source:
                    audio_record = self.recognizer.record(source)
                    try:
                        transcript = self.recognizer.recognize_google(audio_record)
                    except sr.UnknownValueError:
                        transcript = ""
                    except sr.RequestError as e:
                        print(f"Could not request results from Google Speech API; {e}")
                        transcript = ""
                        
            if transcript and stats["duration_seconds"] > 0:
                words = transcript.split()
                stats["wpm"] = (len(words) / stats["duration_seconds"]) * 60.0
                from collections import Counter
                word_counts = Counter(words)
                reps = sum(count - 1 for word, count in word_counts.items() if count > 1)
                stats["transcript_repetitions"] = reps

        except Exception as e:
            print(f"Audio transcription error (make sure ffmpeg is installed): {e}")
        finally:
            # Cleanup temp files
            if os.path.exists(temp_webm_path):
                os.remove(temp_webm_path)
            if os.path.exists(temp_wav_path):
                os.remove(temp_wav_path)

        return transcript, stats
