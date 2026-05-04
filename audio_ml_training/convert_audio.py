import os
import glob
import subprocess

def convert_to_wav(directory):
    ogg_files = glob.glob(os.path.join(directory, "*.ogg"))
    print(f"Found {len(ogg_files)} OGG files in {directory}")
    for ogg in ogg_files:
        wav = os.path.splitext(ogg)[0] + ".wav"
        print(f"Converting {ogg} to {wav}...")
        try:
            # Using ffmpeg
            subprocess.run(["ffmpeg", "-y", "-i", ogg, wav], check=True, stdout=subprocess.PIPE, stderr=subprocess.PIPE)
            print(f"Successfully converted {os.path.basename(ogg)}")
        except Exception as e:
            print(f"Failed to convert {os.path.basename(ogg)} via ffmpeg: {e}")
            try:
                import librosa
                import soundfile as sf
                y, sr = librosa.load(ogg, sr=None)
                sf.write(wav, y, sr)
                print(f"Successfully converted {os.path.basename(ogg)} via librosa/soundfile")
            except Exception as e2:
                print(f"Failed to convert {os.path.basename(ogg)} via librosa/soundfile: {e2}")

if __name__ == "__main__":
    directory = r"d:\AI Autism care platform\audio_ml_training\dataset_audio\SAD"
    convert_to_wav(directory)
