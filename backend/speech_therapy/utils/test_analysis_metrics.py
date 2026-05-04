import sys
import os

# Add the backend directory to sys.path
sys.path.append(os.path.join(os.getcwd(), 'backend'))

from speech_therapy.utils.speech_analyzer import SpeechAnalyzer

def test_metrics():
    analyzer = SpeechAnalyzer() # model_size="tiny" removed as per new test
    mock_segments = [
        {'start': 0.0, 'end': 1.0, 'avg_logprob': -0.1},
        {'start': 1.5, 'end': 2.5, 'avg_logprob': -0.2}, # 0.5s pause
        {'start': 3.5, 'end': 4.5, 'avg_logprob': -0.1}  # 1.0s pause (long gap)
    ]
    mock_text = "I like apples apples" # Repetition
    
    # Passing None for audio_path since we don't have a real file here
    # The detect_stress_and_confidence method would need to be updated to handle volume detection without an audio_path
    # For this test, we assume it can still calculate other metrics.
    # If volume detection is strictly tied to audio_path, this test might need an actual dummy audio file.
    metrics = analyzer.detect_stress_and_confidence(mock_segments, mock_text)
    
    print(f"Metrics: {metrics}")
    assert metrics['pause_count'] == 1
    assert metrics['repetition_count'] == 1
    assert metrics['wpm'] > 0
    assert 'avg_volume' in metrics
    print("Verification script passed successfully!")

if __name__ == "__main__":
    try:
        test_metrics()
    except Exception as e:
        print(f"Verification failed: {e}")
        sys.exit(1)
