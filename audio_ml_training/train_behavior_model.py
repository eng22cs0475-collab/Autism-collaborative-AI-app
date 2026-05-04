import os
import joblib
import numpy as np
import librosa
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import classification_report, accuracy_score

# Configuration
DATASET_DIR = "dataset_audio/dataset" # Assumes user created folders inside this
MODEL_OUTPUT_DIR = "../backend/speech_therapy/utils/models"

def extract_features(file_path):
    """
    Extracts the acoustic features needed for emotional/behavioral classification.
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
        print(f"Error extracting features from {file_path}: {e}")
        return None

def main():
    if not os.path.exists(DATASET_DIR):
        print(f"Directory '{DATASET_DIR}' not found. Please create it and add your class folders.")
        return

    print(f"Scanning '{DATASET_DIR}' for class folders...")
    
    # 1. Discover all classes (folders)
    # E.g., 'ANXIETY', 'HAPPY', 'SHY', etc.
    classes = [d for d in os.listdir(DATASET_DIR) if os.path.isdir(os.path.join(DATASET_DIR, d))]
    
    if not classes:
        print("No class folders found inside the dataset directory. You must create folders for your emotions.")
        return
        
    print(f"Found {len(classes)} classes to train on: {classes}")

    data = []
    labels = []
    total_files = 0
    
    # 2. Extract features dynamically based on folder names
    for emotion_class in classes:
        folder_path = os.path.join(DATASET_DIR, emotion_class)
        file_count = 0
        
        for file in os.listdir(folder_path):
            if file.lower().endswith('.wav'):
                file_path = os.path.join(folder_path, file)
                
                features = extract_features(file_path)
                if features is not None:
                    data.append(features)
                    # Use the explicit folder name (uppercased for consistency) as the label
                    labels.append(emotion_class.upper())
                    file_count += 1
                    total_files += 1
        
        print(f" - Loaded {file_count} valid audio files for class: {emotion_class.upper()}")

    if total_files == 0:
        print("ERROR: No .wav files were found in any of the class folders.")
        return
        
    if len(set(labels)) < 2:
        print("ERROR: A Machine Learning model requires at least TWO distinct classes to learn.")
        print(f"Current unique classes found: {set(labels)}")
        return

    # 3. Prepare Data
    print(f"\nTotal files processed: {total_files}")
    print("Scaling features and setting up training data...")
    X = np.array(data)
    y = np.array(labels)
    
    # Stratify ensures that the 20% test set gets a proportional amount of *every* emotion, 
    # instead of accidentally testing only on "HAPPY"
    X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=42, stratify=y)
    
    scaler = StandardScaler()
    X_train_scaled = scaler.fit_transform(X_train)
    X_test_scaled = scaler.transform(X_test)
    
    # 4. Train Model
    print(f"Training Multi-Class Random Forest Model on {len(set(labels))} classes...")
    # class_weight="balanced" is very important when users provide unequal amounts of data (e.g. 50 Happy files, but only 5 Shy files)
    clf = RandomForestClassifier(n_estimators=100, class_weight="balanced", random_state=42)
    clf.fit(X_train_scaled, y_train)
    
    # 5. Evaluate
    print("\n--- Model Evaluation ---")
    y_pred = clf.predict(X_test_scaled)
    print(f"Overall Accuracy: {accuracy_score(y_test, y_pred) * 100:.2f}%\n")
    print(classification_report(y_test, y_pred))

    # 6. Export
    os.makedirs(MODEL_OUTPUT_DIR, exist_ok=True)
    model_path = os.path.join(MODEL_OUTPUT_DIR, 'behavior_clf.pkl')
    scaler_path = os.path.join(MODEL_OUTPUT_DIR, 'behavior_scaler.pkl')
    
    joblib.dump(clf, model_path)
    joblib.dump(scaler, scaler_path)
    
    print(f"Success! Exported Multi-Class model to {model_path}")

if __name__ == "__main__":
    main()
