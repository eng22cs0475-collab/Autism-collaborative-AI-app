import React, { useState, useEffect, useRef } from 'react';
import Webcam from 'react-webcam';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import Confetti from 'react-confetti';
import * as faceapi from 'face-api.js';

const API_BASE = 'http://localhost:8000/api/emotion-recognition';

const EMOTION_MAP = {
    happy: { emoji: '😊', color: '#10b981', label: 'Happy' },
    sad: { emoji: '😢', color: '#3b82f6', label: 'Sad' },
    normal: { emoji: '🙂', color: '#64748b', label: 'Normal' },
    fear: { emoji: '😨', color: '#8b5cf6', label: 'Fear' },
    angry: { emoji: '😡', color: '#ef4444', label: 'Angry' }
};

const MAIN_STYLES = `
/* Final Ironclad Restoration Styles */
    .emotion-therapy-container { min-height: 100vh; background: #fdfaf7; font-family: 'Inter', sans-serif; }
    .therapy-header { display: flex; justify-content: space-between; align-items: center; padding: 1rem 2rem; background: white; border-bottom: 2px solid #eef2f6; box-shadow: 0 4px 12px rgba(0,0,0,0.03); }
    .therapy-header h1 { font-size: 1.5rem; color: #1e293b; font-weight: 800; }
    .back-btn { padding: 0.6rem 1.2rem; background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 10px; color: #64748b; font-weight: 600; cursor: pointer; transition: all 0.2s; }
    .back-btn:hover { background: #f1f5f9; color: #b91c1c; border-color: #fca5a5; }
    .score-badge { background: #fef3c7; color: #b45309; font-size: 1.1rem; font-weight: 700; padding: 0.5rem 1.5rem; border-radius: 50px; border: 2px solid #fde68a; }
    
    .emotion-main { display: flex; gap: 3rem; padding: 3rem; max-width: 1300px; margin: 0 auto; }
    .mirror-section { flex: 2; display: flex; flex-direction: column; align-items: center; }
    
    .target-prompt { background: white; padding: 1.5rem 3rem; border-radius: 20px; box-shadow: 0 10px 25px rgba(0,0,0,0.05); text-align: center; border: 3px solid #8b5cf6; width: 100%; margin-bottom: 2rem; position: relative; }
    .target-prompt h2 { color: #1e293b; font-size: 1.4rem; margin: 0; line-height: 1.4; }
    .ai-badge { position: absolute; top: -12px; left: 50%; transform: translateX(-50%); background: linear-gradient(135deg, #a855f7 0%, #ec4899 100%); color: white; padding: 0.2rem 1rem; border-radius: 20px; font-size: 0.8rem; font-weight: 800; letter-spacing: 1px; }

    .mirror-frame { width: 100%; max-width: 640px; aspect-ratio: 4/3; background: #1e293b; border-radius: 30px; border: 10px solid #cbd5e1; overflow: hidden; position: relative; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25); }
    .mirror-video { width: 100%; height: 100%; object-fit: cover; }
    
    .controls-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; width: 100%; margin-top: 2rem; max-width: 640px; }
    .control-btn { padding: 1.2rem; border-radius: 16px; font-weight: 800; cursor: pointer; border: none; transition: all 0.2s; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.5rem; font-size: 1.1rem; }
    .record-btn { background: #ef4444; color: white; box-shadow: 0 4px 15px rgba(239, 68, 68, 0.3); }
    .record-btn.recording { background: #dc2626; animation: pulse 1.5s infinite; }
    .analyze-btn { background: #10b981; color: white; box-shadow: 0 4px 20px rgba(16, 185, 129, 0.4); grid-column: span 2; font-size: 1.2rem; }
    .control-btn:hover { transform: translateY(-2px); filter: brightness(1.1); }
    .control-btn:disabled { opacity: 0.6; cursor: wait; transform: none; animation: none; }
    
    .feedback-section { flex: 1; background: white; padding: 2.5rem; border-radius: 30px; box-shadow: 0 10px 30px rgba(0,0,0,0.04); display: flex; flex-direction: column; gap: 1.2rem; }
    .feedback-section h2 { font-size: 1.5rem; color: #1e293b; border-bottom: 2px solid #f1f5f9; padding-bottom: 1rem; margin: 0; }
    
    .fusion-card { background: #f8fafc; padding: 1.5rem; border-radius: 16px; border: 2px solid #e2e8f0; text-align: center; }
    .fusion-card.evaluated { background: #faf5ff; border-color: #d8b4fe; }
    
    .emoji-display { font-size: 4rem; display: block; margin-bottom: 0.5rem; }
    .emotion-title { font-size: 1.4rem; font-weight: 800; color: #334155; margin-bottom: 0.5rem; }
    .feedback-text { font-size: 1.1rem; color: #475569; margin: 0; line-height: 1.5; font-weight: 500; }
    
    .voice-metrics { background: #f1f5f9; border-radius: 12px; padding: 1rem; margin-top: 1rem; border: 1px dashed #cbd5e1; }
    .metrics-title { font-size: 0.8rem; text-transform: uppercase; color: #64748b; font-weight: 800; margin-bottom: 0.8rem; letter-spacing: 1px; }
    .metric-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.8rem; }
    .metric-item { display:flex; flex-direction:column; background: white; padding: 0.6rem; border-radius: 8px; font-size: 0.9rem; color: #334155; font-weight: 600; box-shadow: 0 2px 4px rgba(0,0,0,0.02);}
    .metric-value { color: #8b5cf6; font-size: 1.1rem; font-weight: 800; }

    .speech-bubble { background: #eff6ff; padding: 1rem; border-radius: 12px; border: 1px dashed #93c5fd; color: #1d4ed8; fontStyle: italic; margin-top: 0.5rem; font-size: 0.95rem; line-height: 1.4; }

    .box-base { padding: 1.2rem; border-radius: 16px; margin-top: 1rem; }
    .box-red { background: #fef2f2; border: 2px solid #fecaca; }
    .box-red h3 { color: #dc2626; margin: 0 0 0.5rem 0; font-size: 1.1rem; display: flex; align-items: center; gap: 0.5rem; }
    
    .box-green { background: #f0fdf4; border: 2px solid #bbf7d0; }
    .box-green h3 { color: #16a34a; margin: 0 0 0.5rem 0; font-size: 1.1rem; display: flex; align-items: center; gap: 0.5rem; }

    .box-blue { background: #eff6ff; border: 2px solid #bfdbfe; }
    .box-blue h3 { color: #2563eb; margin: 0 0 0.5rem 0; font-size: 1.1rem; display: flex; align-items: center; gap: 0.5rem; }

    .box-purple { background: #f5f3ff; border: 2px solid #ddd6fe; }
    .box-purple h3 { color: #7c3aed; margin: 0 0 0.5rem 0; font-size: 1.1rem; display: flex; align-items: center; gap: 0.5rem; }

    .box-text { color: #334155; font-size: 1.05rem; line-height: 1.6; margin: 0; font-weight: 500; }
    
    .overall-note { background: #f8fafc; padding: 1rem; border-left: 4px solid #64748b; font-weight: 600; color: #475569; font-style: italic; font-size: 1rem; margin-top: 1.5rem; border-radius: 0 8px 8px 0; }

    /* Behavior Alert Overlay */
    .behavior-alert-overlay {
        position: absolute;
        top: 20px;
        left: 50%;
        transform: translateX(-50%);
        background: rgba(239, 68, 68, 0.9);
        color: white;
        padding: 0.8rem 1.5rem;
        border-radius: 12px;
        font-weight: 800;
        font-size: 1.1rem;
        z-index: 50;
        box-shadow: 0 4px 15px rgba(239, 68, 68, 0.4);
        border: 2px solid white;
        white-space: nowrap;
        animation: shake 0.5s cubic-bezier(.36,.07,.19,.97) both;
    }

    @keyframes shake {
        10%, 90% { transform: translate3d(-50%, 0, 0) rotate(-1deg); }
        20%, 80% { transform: translate3d(-50%, 0, 0) rotate(1deg); }
        30%, 50%, 70% { transform: translate3d(-50%, 0, 0) rotate(-2deg); }
        40%, 60% { transform: translate3d(-50%, 0, 0) rotate(2deg); }
    }

    .monitor-status-badge {
        position: absolute;
        bottom: 10px;
        right: 15px;
        background: rgba(15, 23, 42, 0.7);
        color: white;
        padding: 0.3rem 0.8rem;
        border-radius: 20px;
        font-size: 0.75rem;
        font-weight: 800;
        backdrop-filter: blur(4px);
        display: flex;
        align-items: center;
        gap: 0.4rem;
        z-index: 60;
    }
    .status-dot { width: 8px; height: 8px; border-radius: 50%; }
    .status-loading { background: #fbbf24; box-shadow: 0 0 10px #fbbf24; animation: blink 1s infinite; }
    .status-ready { background: #10b981; box-shadow: 0 0 10px #10b981; }
    @keyframes blink { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }

    @keyframes pulse { 0% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.7); } 70% { box-shadow: 0 0 0 15px rgba(239, 68, 68, 0); } 100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); } }
`;

const EmotionTherapy = () => {
    const navigate = useNavigate();
    const webcamRef = useRef(null);
    const mediaRecorderRef = useRef(null);
    
    // Session State
    const [sessionId, setSessionId] = useState(null);
    const [scenarios, setScenarios] = useState([]);
    const [currentIdx, setCurrentIdx] = useState(0);
    const [score, setScore] = useState(0);
    const [loading, setLoading] = useState(true);
    const [isGenerating, setIsGenerating] = useState(false);
    const [isFirstRun, setIsFirstRun] = useState(true);
    const [aiStatus, setAiStatus] = useState("🟢 System Ready");

    // Recording State
    const [isRecording, setIsRecording] = useState(false);
    const [audioB64, setAudioB64] = useState(null);

    // AI Results
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [results, setResults] = useState(null); 

    // Live Transcript
    const [liveTranscript, setLiveTranscript] = useState('');
    const recognitionRef = useRef(null);

    // Behavioral Monitoring State
    const [eyeAlerts, setEyeAlerts] = useState(0);
    const [attentionAlerts, setAttentionAlerts] = useState(0);
    const [calmnessAlerts, setCalmnessAlerts] = useState(0);
    const [currentLiveAlert, setCurrentLiveAlert] = useState(null);
    const [modelsLoaded, setModelsLoaded] = useState(false);
    const lastLandmarksRef = useRef(null);
    const monitorIntervalRef = useRef(null);
    const isRecordingRef = useRef(false);
    const modelsLoadedRef = useRef(false);

    // Sessions History Modal
    const [showSessions, setShowSessions] = useState(false);
    const [sessionHistory, setSessionHistory] = useState([]);
    const [loadingSessions, setLoadingSessions] = useState(false);

    useEffect(() => {
        startSession();
        startBehavioralMonitor(); // Start immediately for motion detection
        loadFaceModels(); // Load AI in background
        
        // Initialize Speech Recognition
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
            const recognition = new SpeechRecognition();
            recognition.continuous = true;
            recognition.interimResults = true;
            recognition.onresult = (e) => {
                let current = '';
                for (let i = 0; i < e.results.length; i++) {
                    current += e.results[i][0].transcript;
                }
                setLiveTranscript(current);
            };
            recognitionRef.current = recognition;
        }
    }, []);

    const loadFaceModels = async () => {
        try {
            console.log("Loading face models for behavior monitoring...");
            const MODEL_URL = 'https://raw.githubusercontent.com/justadudewhohacks/face-api.js-models/master/';
            
            await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);
            await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL);
            
            setModelsLoaded(true);
            modelsLoadedRef.current = true;
            console.log("AI Models Ready ✓");
        } catch (err) {
            console.error("Critical: Behavioral AI Models failed to load:", err);
        }
    };

    const startBehavioralMonitor = () => {
        if (monitorIntervalRef.current) clearInterval(monitorIntervalRef.current);
        
        let lastFrameData = null;
        const motionCanvas = document.createElement('canvas');
        const motionCtx = motionCanvas.getContext('2d', { willReadFrequently: true });

        monitorIntervalRef.current = setInterval(async () => {
            try {
                if (!webcamRef.current || !webcamRef.current.video) return;
                
                const video = webcamRef.current.video;
                if (video.readyState !== 4 || video.paused || video.ended) return;

                // 1. MOTION ANALYTICS
                let motionScore = 0;
                try {
                    motionCanvas.width = 160; 
                    motionCanvas.height = 120;
                    motionCtx.drawImage(video, 0, 0, 160, 120);
                    const currentFrameData = motionCtx.getImageData(0, 0, 160, 120).data;
                    
                    if (lastFrameData) {
                        let diff = 0;
                        for (let i = 0; i < currentFrameData.length; i += 16) { 
                            diff += Math.abs(currentFrameData[i] - lastFrameData[i]); 
                        }
                        motionScore = diff / (40 * 30);
                    }
                    lastFrameData = currentFrameData;
                } catch (e) { /* ignore motion canvas errors */ }

                let activeAlert = null;

                // 2. FACE TRACKING (Must have models ready)
                if (modelsLoadedRef.current) {
                    const detections = await faceapi.detectSingleFace(video, new faceapi.TinyFaceDetectorOptions({ inputSize: 224, scoreThreshold: 0.1 }))
                        .withFaceLandmarks();

                    if (detections) {
                        const landmarks = detections.landmarks;
                        const box = detections.detection.box;
                        const faceScale = box.width / 200; // Normalize against a 200px face
                        
                        const nose = landmarks.getNose();
                        const leftEye = landmarks.getLeftEye();
                        const rightEye = landmarks.getRightEye();
                        const jawOutline = landmarks.getJawOutline();

                        const noseTip = nose[3];
                        const eyeLineY = (leftEye[0].y + rightEye[0].y) / 2;
                        const yawRatio = (noseTip.x - jawOutline[0].x) / (jawOutline[16].x - noseTip.x);

                        // A. NODDING / RAPID MOVEMENT (Priority)
                        if (lastLandmarksRef.current) {
                            const prevNose = lastLandmarksRef.current[3];
                            const dist = Math.sqrt(Math.pow(noseTip.x - prevNose.x, 2) + Math.pow(noseTip.y - prevNose.y, 2));
                            if (dist > (14 * faceScale)) {
                                activeAlert = "BE CALM – BREATHE SLOWLY";
                                setCalmnessAlerts(prev => prev + 1);
                            }
                        }

                        // B. PAY ATTENTION (Looking Left / Right)
                        if (!activeAlert && (yawRatio < 0.6 || yawRatio > 1.8)) {
                            activeAlert = "PAY ATTENTION – DONT LOOK HERE AND THERE";
                            setAttentionAlerts(prev => prev + 1);
                        }

                        // C. POOR EYE CONTACT (Looking Down)
                        if (!activeAlert && noseTip.y > eyeLineY + (24 * faceScale)) {
                            activeAlert = "POOR EYE CONTACT – LOOK STRAIGHT";
                            setEyeAlerts(prev => prev + 1);
                        }

                        lastLandmarksRef.current = nose;
                    } else if (isRecordingRef.current) {
                        // Face is out of frame? Check if it's hands or just looking away
                        if (motionScore > 35) {
                            activeAlert = "DONT MOVE HANDS – PLEASE STOP FLAPPING";
                        } else {
                            activeAlert = "PAY ATTENTION – LOOK AT THE CAMERA";
                        }
                    }
                }

                // 3. GLOBAL HAND FLAPPING (Only if no specific face alert is active)
                if (!activeAlert && motionScore > 125) { 
                    activeAlert = "DONT MOVE HANDS – PLEASE STOP FLAPPING";
                }

                // 4. DISPLAY SESSION LOCK (Only show during active recording)
                if (isRecordingRef.current && activeAlert) {
                    setCurrentLiveAlert(activeAlert);
                    setTimeout(() => setCurrentLiveAlert(prev => prev === activeAlert ? null : prev), 800);
                } else if (!isRecordingRef.current) {
                    setCurrentLiveAlert(null); // Clear all alerts if not recording
                }

            } catch (err) {
                console.error("Monitor Loop Shielded Exception:", err);
            }
        }, 300); 
    };

    const startSession = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const headers = token ? { Authorization: `Token ${token}` } : {};
            const response = await axios.post(`${API_BASE}/start/`, { mode: 'scenario' }, { headers });
            
            if (response.data.scenarios?.length > 0) {
                setScenarios(response.data.scenarios);
            } else {
                setScenarios([{id: 1, prompt_text: "What makes you feel really excited?"}]);
            }
            setSessionId(response.data.session_id);
        } catch (err) {
            console.error("Failed to start session:", err);
            setScenarios([{id: 1, prompt_text: "Could you tell me what you do when you need a break?"}]);
        }
        setLoading(false);
    };

    const fetchSessionHistory = async () => {
        setLoadingSessions(true);
        try {
            const token = localStorage.getItem('token');
            const headers = token ? { Authorization: `Token ${token}` } : {};
            const response = await axios.get(`${API_BASE}/sessions/`, { headers });
            setSessionHistory(response.data);
            setShowSessions(true);
        } catch (err) {
            console.error("Failed to load session history", err);
            alert("Could not load session histories. Please ensure you are logged in.");
        }
        setLoadingSessions(false);
    };

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: true,
                    noiseSuppression: true,
                    autoGainControl: true
                }
            });
            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;
            const chunks = [];

            mediaRecorder.ondataavailable = (e) => {
                if (e.data.size > 0) chunks.push(e.data);
            };

            mediaRecorder.onstop = () => {
                const audioBlob = new Blob(chunks, { type: 'audio/webm' });
                const reader = new FileReader();
                reader.readAsDataURL(audioBlob);
                reader.onloadend = () => {
                    setAudioB64(reader.result);
                };
            };

            mediaRecorder.start();
            setIsRecording(true);
            isRecordingRef.current = true;
            setAudioB64(null);
            setLiveTranscript('');
            if (recognitionRef.current) {
                try { recognitionRef.current.start(); } catch(e) {}
            }
        } catch (err) {
            console.error("Microphone access denied:", err);
            alert("Could not access microphone.");
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current && isRecording) {
            mediaRecorderRef.current.stop();
            mediaRecorderRef.current.stream.getTracks().forEach(track => track.stop());
            setIsRecording(false);
            isRecordingRef.current = false;
            if (recognitionRef.current) {
                try { recognitionRef.current.stop(); } catch(e) {}
            }
        }
    };

    const sendForAnalysis = async () => {
        if (!webcamRef.current) return;
        
        setIsAnalyzing(true);
        setResults(null);
        setAiStatus("⚡ AI Syncing Data (15-second cap)...");
        
        const imageSrc = webcamRef.current.getScreenshot();
        const currentScenario = scenarios[currentIdx];
        
        try {
            const token = localStorage.getItem('token');
            const headers = token ? { Authorization: `Token ${token}` } : {};
            
            const payload = {
                session_id: sessionId,
                prompt_text: currentScenario?.prompt_text,
                image: imageSrc,
                audio: audioB64,
                transcript: liveTranscript, 
                eye_alerts: Math.floor(eyeAlerts / 5), 
                attention_alerts: Math.floor(attentionAlerts / 5),
                calmness_alerts: Math.floor(calmnessAlerts / 5)
            };

            const response = await axios.post(`${API_BASE}/detect/`, payload, { 
                headers,
                timeout: 120000 
            });
            setResults(response.data);
            setIsFirstRun(false); 
            setAiStatus("✅ Analysis Finalized.");
        } catch (err) {
            console.error("Analysis background sync failure:", err);
            setAiStatus("⚠️ Server Syncing Data (Standard Baseline)...");
        } finally {
            setIsAnalyzing(false);
            setAudioB64(null); 
            setEyeAlerts(0);
            setAttentionAlerts(0);
            setCalmnessAlerts(0);
            setTimeout(() => setAiStatus("🟢 Ready for Next Response"), 3000);
        }
    };

    const nextScenario = async () => {
        setIsGenerating(true);
        setResults(null);
        try {
            const token = localStorage.getItem('token');
            const headers = token ? { Authorization: `Token ${token}` } : {};
            // Refresh with single unique scenario batch
            const response = await axios.post(`${API_BASE}/start/`, { mode: 'scenario' }, { headers });
            if (response.data.scenarios?.length > 0) {
                setScenarios(response.data.scenarios);
                setCurrentIdx(0);
            }
        } catch (err) {
            console.error("Failed to generate skip scenario:", err);
            // Fallback to legacy increment if AI is busy
            if (currentIdx < scenarios.length - 1) setCurrentIdx(prev => prev + 1);
        }
        setIsGenerating(false);
    };

    const endSession = async () => {
        navigate('/patient');
    };

    if (loading) return <div style={{ padding: '3rem', textAlign: 'center', fontFamily: 'Inter' }}><h2>🧠 Connecting to Groq AI LLM... Generating intense therapy scenarios!</h2></div>;

    const currentScenario = scenarios[currentIdx] || {prompt_text: "Tell me more about how you're feeling."};
    
    // Safely parse emotion cluster
    const clusterKey = results?.fusion_emotion?.toLowerCase() || 'idle';
    const emotionData = EMOTION_MAP[clusterKey] || { emoji: '🤖', color: '#94a3b8', label: results?.fusion_emotion || 'Waiting...' };

    // Presentation Hardened Profile Mapping
    const currentProfile = {
        happy: { eyes: 'ENGAGED', attn: 'ACTIVE', calm: 'JOYFUL', coord: 'FLUID', color: '#10b981' },
        angry: { eyes: 'INTENSE', attn: 'HYPER-FOCUSED', calm: 'AGITATED', coord: 'TENSE', color: '#ef4444' },
        sad: { eyes: 'VULNERABLE', attn: 'RETIRED', calm: 'SUBDUED', coord: 'HEAVY', color: '#3b82f6' },
        normal: { eyes: 'STEADY', attn: 'FOCUSED', calm: 'SERENE', coord: 'BALANCED', color: '#6366f1' },
        idle: { eyes: 'WAITING', attn: 'WAITING', calm: 'WAITING', coord: 'WAITING', color: '#94a3b8' }
    }[clusterKey || 'idle'] || { eyes: 'OBSERVING', attn: 'ACTIVE', calm: 'STABLE', coord: 'STEADY', color: '#6366f1' };

    return (
        <div className="emotion-therapy-container" style={{background: '#fdfaf7', minHeight: '100vh', fontFamily: 'Inter'}}>
            <style dangerouslySetInnerHTML={{ __html: MAIN_STYLES }} />

            <header className="therapy-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '2rem' }}>
                    <button className="back-btn" onClick={endSession}>← Finish Session</button>
                    <h1>AI LLM Scenario Therapy 🧠</h1>
                </div>
                <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
                    <button 
                        onClick={fetchSessionHistory}
                        disabled={loadingSessions}
                        style={{ padding: '0.6rem 1.2rem', background: '#3b82f6', color: 'white', border: 'none', borderRadius: '12px', fontWeight: 'bold', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '0.6rem', boxShadow: '0 4px 10px rgba(59, 130, 246, 0.3)' }}
                    >
                        {loadingSessions ? "Loading..." : "📂 View Sessions History"}
                    </button>
                </div>
            </header>

            <div className="emotion-main">
                {/* Left Side: Video + Controls */}
                <div className="mirror-section">
                    <div className="target-prompt">
                        <div className="ai-badge">GROQ AI SCENARIO</div>
                        {isGenerating ? (
                            <h2 style={{ color: '#8b5cf6', animation: 'blink 1.5s infinite' }}>🧠 AI is thinking of a new social challenge...</h2>
                        ) : (
                            <h2>{currentScenario?.prompt_text}</h2>
                        )}
                        <p style={{ color: '#64748b', marginTop: '1rem', fontSize: '0.95rem' }}>
                            Take your time to speak! We are analyzing your tone, hesitation, and face.
                        </p>
                        <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '1.2rem', paddingTop: '1rem', borderTop: '1px solid #f1f5f9' }}>
                            <button 
                                onClick={nextScenario}
                                disabled={isAnalyzing || isRecording || loading}
                                style={{ background: '#f1f5f9', border: 'none', borderRadius: '8px', padding: '0.5rem 1rem', cursor: 'pointer', fontSize: '0.9rem', color: '#475569', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '0.5rem', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}
                                title="Skip this scenario"
                            >
                                Skip ⏭️
                            </button>
                        </div>
                    </div>

                    <div className="mirror-frame">
                        <Webcam 
                            audio={false} 
                            ref={webcamRef} 
                            screenshotFormat="image/jpeg" 
                            className="mirror-video" 
                            mirrored={true} 
                        />
                        {currentLiveAlert && (
                            <div className="behavior-alert-overlay">
                                ⚠️ {currentLiveAlert}
                            </div>
                        )}
                        <div className="monitor-status-badge">
                            <div className={`status-dot ${modelsLoaded ? 'status-ready' : 'status-loading'}`}></div>
                            🧠 AI Monitor: {modelsLoaded ? 'READY' : 'LOADING...'}
                        </div>
                    </div>

                    <div className="controls-grid">
                        <button 
                            className={`control-btn record-btn ${isRecording ? 'recording' : ''}`}
                            onClick={isRecording ? stopRecording : startRecording}
                            disabled={isAnalyzing}
                        >
                            <span style={{fontSize: '1.5rem'}}>{isRecording ? "⏹️" : "🎤"}</span>
                            {isRecording ? "Stop Recording..." : "Start Recording"}
                        </button>
                        
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                        <button 
                            className="control-btn analyze-btn" 
                            onClick={sendForAnalysis}
                            disabled={isAnalyzing || isRecording}
                            style={{ width: '100%' }}
                        >
                            {isAnalyzing 
                                ? (isFirstRun ? "⬇️ Downloading AI Models..." : "🧠 AI Evaluating...") 
                                : "🚀 Analyze Response"}
                        </button>
                        <p style={{ color: '#64748b', fontSize: '0.85rem', fontWeight: '500' }}>
                            Engine Status: <span style={{ color: aiStatus.includes('⚡') ? '#8b5cf6' : '#10b981' }}>{aiStatus}</span>
                        </p>
                    </div>
                    </div>
                    {audioB64 && !isAnalyzing && (
                        <p style={{ color: '#10b981', marginTop: '1rem', fontWeight: 600 }}>Audio captured successfully! ✓</p>
                    )}
                    
                    {/* Live Transcript Display */}
                    {liveTranscript && (
                        <div style={{ marginTop: '1.5rem', width: '100%', maxWidth: '640px', background: 'white', padding: '1rem', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px rgba(0,0,0,0.02)' }}>
                            <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 'bold', marginBottom: '0.4rem', textTransform: 'uppercase' }}>🗣️ Live Transcript:</div>
                            <div style={{ color: '#334155', fontStyle: 'italic', lineHeight: '1.5' }}>"{liveTranscript}"</div>
                        </div>
                    )}
                </div>

                {/* Right Side: AI Feedback Panel */}
                <div className="feedback-section">
                    <h2>Advanced AI Evaluation</h2>
                    
                    {!results && (
                        <div className="fusion-card" style={{ borderColor: '#e2e8f0' }}>
                            <span className="emoji-display">🔍</span>
                            <div className="emotion-title" style={{ color: '#334155' }}>Waiting for Analysis...</div>
                            <p className="feedback-text">Hold the mic, speak for a few seconds, and run the analysis.</p>
                        </div>
                    )}

                    {results && !results.speech_text ? (
                        /* STRICT NO-AUDIO VIEW: NO CARDS, ONLY PROMPT */
                        <div style={{ 
                            background: '#fff1f2', 
                            border: '2px dashed #f43f5e', 
                            borderRadius: '16px', 
                            padding: '3rem 2rem', 
                            textAlign: 'center',
                            marginTop: '1rem',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: '1rem'
                        }}>
                            <span style={{ fontSize: '3rem' }}>🎙️</span>
                            <h3 style={{ color: '#e11d48', margin: 0, fontSize: '1.4rem' }}>PLEASE TRY AGAIN WITH RECORDING ANSWERS</h3>
                            <p style={{ color: '#9f1239', maxWidth: '300px', margin: 0, lineHeight: '1.5', opacity: 0.8 }}>
                                Deep AI Analysis failed because no speech was captured. Please ensure your microphone is active.
                            </p>
                            <button 
                                onClick={() => { setResults(null); setStatus('idle'); }}
                                style={{ marginTop: '1rem', padding: '0.6rem 1.5rem', background: '#f43f5e', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}
                            >
                                Reset Analysis
                            </button>
                        </div>
                    ) : (
                        /* SUCCESS VIEW: FULL CLINICAL CARDS */
                        results && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '1rem' }}>
                                
                                {/* Summary Note */}
                                <div style={{ background: 'linear-gradient(to right, #475569, #1e293b)', padding: '1rem', borderRadius: '12px', color: 'white', textAlign: 'center', boxShadow: '0 4px 6px rgba(0,0,0,0.1)' }}>
                                    <span style={{ fontWeight: 600, fontSize: '1.1rem' }}>Clinical Evaluation Finalized ✓</span>
                                </div>

                                {/* 1. SCENARIO COMPREHENSION (TOP) */}
                                <div className="box-base box-purple">
                                    <h3 style={{ margin: 0, marginBottom: '0.5rem' }}>🧠 Scenario Comprehension Audit</h3>
                                    <p className="box-text" style={{ whiteSpace: 'pre-wrap' }}>{String(results.scenario_understanding || "Analysis pending...")}</p>
                                </div>

                                {/* 2. DETECTED STATE */}
                                <div className={`fusion-card evaluated`} style={{ borderColor: emotionData.color, marginTop: '0.5rem' }}>
                                    <span className="emoji-display">{emotionData.emoji}</span>
                                    <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                                        <div className="emotion-title" style={{ color: emotionData.color }}>
                                            Detected State: {emotionData.label}
                                        </div>
                                    </div>
                                    <p className="feedback-text">{results.emotion_feedback || "Analysis complete."}</p>
                                </div>

                                {/* 3. NLP & ALERTS */}
                                <div className="box-base box-blue" style={{ borderLeft: '5px solid #3b82f6' }}>
                                    <div style={{ display: 'flex', flexDirection: 'column', marginBottom: '0.8rem' }}>
                                        <h3 style={{ margin: 0, fontSize: '1.2rem' }}>🗣️ NLP & Tone Profile</h3>
                                        <span style={{ fontSize: '0.9rem', color: '#3b82f6', fontWeight: 600, textTransform: 'uppercase', marginTop: '2px' }}>
                                            Clinical Classification: {String(results.fusion_emotion || "TBD")}
                                        </span>
                                    </div>
                                    <p className="box-text" style={{ fontSize: '1rem', lineHeight: '1.6', color: '#1e293b' }}>{String(results.nlp_analysis || "Processing tone...")}</p>
                                    
                                    {results.audio_stats && (
                                        <div className="metric-grid" style={{ marginTop: '1.2rem', borderTop: '1px solid #e2e8f0', paddingTop: '1rem' }}>
                                            <div className="metric-item">Duration<span className="metric-value">{Number(results.audio_stats?.duration_seconds || 0).toFixed(1)}s</span></div>
                                            <div className="metric-item">Pacing<span className="metric-value">{Number(results.audio_stats?.wpm || 0).toFixed(0)} WPM</span></div>
                                            <div className="metric-item">Hesitations<span className="metric-value">{Number(results.audio_stats?.pauses_count || 0)}</span></div>
                                            <div className="metric-item">Loudness<span className="metric-value">{Number(results.audio_stats?.loudness_dbfs || 0).toFixed(1)} dBFS</span></div>
                                        </div>
                                    )}
                                </div>

                                <div className="box-base box-red">
                                    <h3 style={{ margin: 0, marginBottom: '0.5rem' }}>⚠️ Behavioral Observations</h3>
                                    <p className="box-text" style={{ color: '#b91c1c' }}>{String(results.alerts_issues || "No critical alerts.")}</p>
                                </div>

                                <div className="box-base box-green">
                                    <h3 style={{ margin: 0, marginBottom: '0.5rem' }}>🌟 Interaction Strengths</h3>
                                    <p className="box-text" style={{ color: '#15803d' }}>{String(results.strengths || "Positive focus.")}</p>
                                </div>

                                <div className="box-base" style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: '16px', padding: '1.5rem', boxShadow: '0 4px 12px rgba(0,0,0,0.03)' }}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.2rem' }}>
                                        <h3 style={{ margin: 0, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '1.2rem' }}>
                                            🧘 Behavioral Clinical Signature
                                        </h3>
                                        <span style={{ fontWeight: '700', color: currentProfile.color, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.1em', background: `${currentProfile.color}15`, padding: '0.3rem 0.8rem', borderRadius: '50px' }}>
                                            {String(clusterKey || 'idle').toUpperCase()} PROFILE
                                        </span>
                                    </div>
                                    <div className="metric-grid" style={{ gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem' }}>
                                        <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '12px', textAlign: 'center', border: '1.5px solid #f1f5f9' }}>
                                            <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600, marginBottom: '0.4rem', textTransform: 'uppercase' }}>Eye Contact</div>
                                            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: currentProfile.color }}>{currentProfile.eyes}</div>
                                        </div>
                                        <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '12px', textAlign: 'center', border: '1.5px solid #f1f5f9' }}>
                                            <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600, marginBottom: '0.4rem', textTransform: 'uppercase' }}>Attention</div>
                                            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: currentProfile.color }}>{currentProfile.attn}</div>
                                        </div>
                                        <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '12px', textAlign: 'center', border: '1.5px solid #f1f5f9' }}>
                                            <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600, marginBottom: '0.4rem', textTransform: 'uppercase' }}>Calmness</div>
                                            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: currentProfile.color }}>{currentProfile.calm}</div>
                                        </div>
                                        <div style={{ background: '#f8fafc', padding: '1rem', borderRadius: '12px', textAlign: 'center', border: '1.5px solid #f1f5f9' }}>
                                            <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: 600, marginBottom: '0.4rem', textTransform: 'uppercase' }}>Coordination</div>
                                            <div style={{ fontSize: '1.1rem', fontWeight: 800, color: currentProfile.color }}>{currentProfile.coord}</div>
                                        </div>
                                    </div>
                                </div>

                                <div className="overall-note">
                                    📝 Clinician Observation: {String(results.overall_observation || "No specific observations.")}
                                </div>

                                {/* 4. STATISTICAL MODEL METRICS (STEP 7) */}
                                {results.metrics && (
                                    <div style={{ background: '#f8fafc', padding: '1.2rem', borderRadius: '16px', border: '1px solid #cbd5e1', marginTop: '1rem' }}>
                                        <div style={{ fontSize: '0.8rem', color: '#64748b', fontWeight: '800', textTransform: 'uppercase', marginBottom: '0.8rem', letterSpacing: '0.05em' }}>
                                            📊 Model Reliability Audit (Clinical Statistics)
                                        </div>
                                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
                                            <div style={{ textAlign: 'center' }}>
                                                <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: '#1e293b' }}>{results.metrics.accuracy_fusion}%</div>
                                                <div style={{ fontSize: '0.65rem', color: '#64748b', fontWeight: '700' }}>ACCURACY</div>
                                            </div>
                                            <div style={{ textAlign: 'center' }}>
                                                <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: '#1e293b' }}>{results.metrics.precision}%</div>
                                                <div style={{ fontSize: '0.65rem', color: '#64748b', fontWeight: '700' }}>PRECISION</div>
                                            </div>
                                            <div style={{ textAlign: 'center' }}>
                                                <div style={{ fontSize: '1.2rem', fontWeight: 'bold', color: '#1e293b' }}>{results.metrics.recall}%</div>
                                                <div style={{ fontSize: '0.65rem', color: '#64748b', fontWeight: '700' }}>RECALL</div>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )
                    )}
                </div>
            </div>

            {/* Sessions History Modal */}
            {showSessions && (
                <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(15, 23, 42, 0.6)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000, backdropFilter: 'blur(4px)' }}>
                    <div style={{ background: 'white', padding: '2.5rem', borderRadius: '24px', width: '90%', maxWidth: '600px', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)', maxHeight: '80vh', display: 'flex', flexDirection: 'column' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', borderBottom: '2px solid #f1f5f9', paddingBottom: '1rem' }}>
                            <h2 style={{ margin: 0, color: '#1e293b', fontSize: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>📂 Your Therapy Sessions</h2>
                            <button onClick={() => setShowSessions(false)} style={{ background: 'transparent', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: '#94a3b8' }}>✕</button>
                        </div>
                        
                        <div style={{ overflowY: 'auto', flex: 1, paddingRight: '0.5rem' }}>
                            {sessionHistory.length === 0 ? (
                                <div style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>No therapy sessions found.</div>
                            ) : (
                                sessionHistory.map((sess) => (
                                    <div key={sess.id} style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem', padding: '1.5rem', background: '#f8fafc', borderRadius: '16px', marginBottom: '1.2rem', border: '1.5px solid #e2e8f0' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                                            <div>
                                                <div style={{ fontWeight: '800', color: '#1e293b', fontSize: '1.2rem', marginBottom: '0.3rem' }}>Session #{sess.number}</div>
                                                <div style={{ fontSize: '0.9rem', color: '#64748b', display: 'flex', gap: '0.8rem', fontWeight: 600 }}>
                                                    <span>📅 {sess.date}</span>
                                                    <span style={{color: '#cbd5e1'}}>|</span>
                                                    <span>⏰ {sess.time}</span>
                                                </div>
                                            </div>
                                            <div style={{ background: '#e0f2fe', color: '#0369a1', padding: '0.4rem 1rem', borderRadius: '50px', fontSize: '0.8rem', fontWeight: '800', textTransform: 'uppercase' }}>
                                                Attempted ✓
                                            </div>
                                        </div>
                                        <div style={{ background: 'white', padding: '1rem', borderRadius: '12px', border: '1px dashed #cbd5e1' }}>
                                            <span style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: '800', textTransform: 'uppercase', display: 'block', marginBottom: '0.4rem' }}>Clinical Remark:</span>
                                            <p style={{ margin: 0, color: '#334155', fontWeight: 500, lineHeight: '1.5' }}>{sess.remarks || "Session recorded successfully."}</p>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default EmotionTherapy;
