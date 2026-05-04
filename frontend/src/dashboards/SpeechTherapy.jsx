import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { getNextPrompt, startTherapySession, endTherapySession, analyzeSpeechAttempt, skipPrompt, getGrammarAnalysis, getSessionHistory } from '../api/speechTherapyApi';
import { useAuth } from '../context/AuthContext';

const SpeechTherapy = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [currentPrompt, setCurrentPrompt] = useState(null);
    const [currentSession, setCurrentSession] = useState(null);
    const [history, setHistory] = useState([]);
    const [showHistory, setShowHistory] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [feedback, setFeedback] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [selectedLevel, setSelectedLevel] = useState(1);
    const [grammarAnalysis, setGrammarAnalysis] = useState(null);
    const [showGrammar, setShowGrammar] = useState(false);
    const [grammarLoading, setGrammarLoading] = useState(false);
    const [showReportMenu, setShowReportMenu] = useState(false);

    const mediaRecorderRef = useRef(null);
    const audioChunksRef = useRef([]);
    const isMounted = useRef(true);

    // TTS Voice Assistant Utility
    const speakText = (text) => {
        if (!text) return;
        window.speechSynthesis.cancel(); // Stop talking before starting
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.9; // Slightly slower for clarity
        utterance.pitch = 1.1; // Slightly higher/friendlier pitch
        window.speechSynthesis.speak(utterance);
    };

    // Auto-speak feedback when it arrives
    useEffect(() => {
        if (feedback?.feedback) {
            let fullSpeech = feedback.feedback;

            // Check for phoneme errors to include in speech
            const omissions = feedback.phoneme_errors?.omissions;
            if (omissions && omissions.length > 0) {
                fullSpeech += ". Try to focus on these sounds: " + omissions.join(", ");
            }

            speakText(fullSpeech);
        }
    }, [feedback]);

    // Start session on component mount
    useEffect(() => {
        isMounted.current = true;
        const init = async () => {
            console.log("SpeechTherapy: init started");
            setLoading(true);
            try {
                const session = await startTherapySession();
                console.log("SpeechTherapy: session started", session);
                if (!isMounted.current) return;
                setCurrentSession(session);

                // Fetch history alongside session start
                fetchHistory();

                const prompt = await getNextPrompt([], session.id);
                console.log("SpeechTherapy: initial prompt fetched", prompt);
                if (!isMounted.current) return;

                if (!prompt || !prompt.text) {
                    throw new Error("Initial prompt was empty or malformed");
                }

                setCurrentPrompt(prompt);
            } catch (err) {
                if (!isMounted.current) return;
                console.error("SpeechTherapy: init failed", err);
                const diagnosticMsg = `Init Error: ${err.message} | Path: ${err.config?.url || 'N/A'} | Status: ${err.response?.status || 'N/A'}`;
                setError(diagnosticMsg);
            } finally {
                if (isMounted.current) setLoading(false);
            }
        };
        init();

        return () => {
            isMounted.current = false;
            // Removed auto-ending session to prevent race conditions in double-mount
        };
    }, []);

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({
                audio: {
                    echoCancellation: false,
                    noiseSuppression: false,
                    autoGainControl: true
                }
            });
            mediaRecorderRef.current = new MediaRecorder(stream);
            audioChunksRef.current = [];

            mediaRecorderRef.current.ondataavailable = (event) => {
                audioChunksRef.current.push(event.data);
            };

            mediaRecorderRef.current.onstop = async () => {
                const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/wav' });
                handleAnalysis(audioBlob);
            };

            mediaRecorderRef.current.start();
            setIsRecording(true);
            setFeedback(null);
        } catch (err) {
            console.error("Microphone access denied:", err);
            setError("Could not access microphone.");
        }
    };

    const stopRecording = () => {
        if (mediaRecorderRef.current) {
            mediaRecorderRef.current.stop();
            setIsRecording(false);
        }
    };

    const parseError = (err) => {
        if (err.response?.data) {
            if (typeof err.response.data === 'string') return err.response.data;
            if (err.response.data.detail) return err.response.data.detail;
            if (err.response.data.error) return err.response.data.error;
            if (Array.isArray(err.response.data)) return err.response.data[0];
            return Object.entries(err.response.data)
                .map(([key, value]) => `${key}: ${Array.isArray(value) ? value[0] : value}`)
                .join(', ');
        }
        return err.message || "An unknown error occurred.";
    };

    const handleAnalysis = async (audioBlob) => {
        setLoading(true);
        try {
            const result = await analyzeSpeechAttempt(currentSession.id, currentPrompt.id, audioBlob);
            setFeedback(result);

            // Update real-time session score
            if (result.session_stats) {
                setCurrentSession(prev => ({
                    ...prev,
                    avg_accuracy: result.session_stats.avg_accuracy,
                    total_attempts: result.session_stats.total_attempts
                }));
                // Refresh history to reflect latest attempt
                fetchHistory();
            }
        } catch (err) {
            console.error("Analysis failed:", err);
            setError(parseError(err));
        } finally {
            setLoading(false);
        }
    };

    const fetchHistory = async () => {
        try {
            const data = await getSessionHistory();
            setHistory(data);
        } catch (err) {
            console.error("Failed to fetch history:", err);
        }
    };

    const fetchNext = async (levelOverride = null, isSkip = false) => {
        setLoading(true);
        setFeedback(null);
        try {
            if (isSkip && currentPrompt && currentSession) {
                console.log("SpeechTherapy: skipping prompt", currentPrompt.id);
                await skipPrompt(currentPrompt.id, currentSession.id);
            }

            setShowGrammar(false);
            setGrammarAnalysis(null);

            const targetLevel = levelOverride || selectedLevel;
            console.log("SpeechTherapy: fetching next prompt", { targetLevel, session: currentSession?.id });
            const prompt = await getNextPrompt([], currentSession?.id, targetLevel);
            console.log("SpeechTherapy: fetched next prompt", prompt);

            if (!prompt || !prompt.text) {
                throw new Error("Fetched prompt was empty or malformed");
            }

            setCurrentPrompt(prompt);
        } catch (err) {
            console.error("SpeechTherapy: fetchNext failed", err);
            const diagnosticMsg = `FetchNext Error: ${err.message} | Path: ${err.config?.url || 'N/A'} | Status: ${err.response?.status || 'N/A'}`;
            setError(diagnosticMsg);
        } finally {
            setLoading(false);
        }
    };

    const handleViewReport = async () => {
        if (!currentSession) return;
        try {
            const user = JSON.parse(localStorage.getItem('user'));
            const token = user?.token;
            if (!token) throw new Error("No authentication token found");

            const response = await fetch(`http://localhost:8000/api/speech-therapy/session/${currentSession.id}/download-report/`, {
                headers: { 'Authorization': `Token ${token}` }
            });
            if (!response.ok) throw new Error("Failed to load report");
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            window.open(url, '_blank');
        } catch (err) {
            console.error("Report view failed:", err);
            alert("Could not view report. Error: " + err.message);
        }
    };

    const handleDownloadReport = async () => {
        if (!currentSession) return;
        try {
            const user = JSON.parse(localStorage.getItem('user'));
            const token = user?.token;
            if (!token) throw new Error("No authentication token found");

            const response = await fetch(`http://localhost:8000/api/speech-therapy/session/${currentSession.id}/download-report/`, {
                headers: { 'Authorization': `Token ${token}` }
            });
            if (!response.ok) throw new Error("Failed to download report");
            const blob = await response.blob();
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `Speech_Therapy_Report_${currentSession.id}.pdf`;
            document.body.appendChild(a);
            a.click();
            window.URL.revokeObjectURL(url);
            document.body.removeChild(a);
        } catch (err) {
            console.error("Report download failed:", err);
            alert("Could not download report. Error: " + err.message);
        }
    };

    const handleLevelChange = async (level) => {
        if (level === selectedLevel) return;
        setSelectedLevel(level);
        setShowGrammar(false);
        setGrammarAnalysis(null);
        await fetchNext(level);
    };

    const handleGrammarLearn = async () => {
        if (grammarAnalysis) {
            setShowGrammar(!showGrammar);
            return;
        }

        setGrammarLoading(true);
        try {
            const result = await getGrammarAnalysis(currentPrompt.id);
            setGrammarAnalysis(result.grammar_breakdown);
            setShowGrammar(true);
        } catch (err) {
            console.error("Grammar analysis failed:", err);
            setError("Could not load grammar analysis.");
        } finally {
            setGrammarLoading(false);
        }
    };

    if (error) {
        return (
            <div className="therapy-error">
                <h2>Opps! Session failed to start.</h2>
                <div style={{ background: '#fee2e2', padding: '1rem', borderRadius: '12px', margin: '1rem 0', color: '#b91c1c', textAlign: 'left' }}>
                    <p><strong>Account:</strong> {user?.username} ({user?.role === 'patient' || user?.is_patient ? "Patient" : "Other Role"})</p>
                    <p><strong>Error:</strong> {error}</p>
                </div>
                <p style={{ color: '#64748b' }}>Please ensure you are logged in as a Patient and your profile is approved.</p>
                <button onClick={() => navigate('/patient/')} style={{ marginTop: '2rem' }}>Go Back</button>
            </div>
        );
    }

    if (loading && !currentPrompt) {
        return <div className="therapy-loading"><h1>Preparing AI Therapy...</h1></div>;
    }

    return (
        <div className="speech-therapy-container">
            <header className="therapy-header">
                <button className="back-btn" onClick={() => navigate('/patient/')}>
                    ← Quit Session
                </button>
                <h1>Adaptive AI Speech Therapy</h1>
                <div className="header-actions">
                    <div className="report-dropdown-container">
                        <button className="download-report-btn" onClick={() => setShowReportMenu(!showReportMenu)} title="Progress Report Options" disabled={!currentSession}>
                            📊 Progress Report {showReportMenu ? '▲' : '▼'}
                        </button>
                        {showReportMenu && (
                            <div className="report-dropdown-menu">
                                <button onClick={() => { setShowReportMenu(false); handleViewReport(); }}>👁️ View Report</button>
                                <button onClick={() => { setShowReportMenu(false); handleDownloadReport(); }}>📥 Download Report</button>
                            </div>
                        )}
                    </div>
                    <button className="history-toggle-btn" onClick={() => setShowHistory(!showHistory)}>
                        {showHistory ? '✕ Close History' : '🕒 View History'}
                    </button>
                    <div className="session-stats">
                        Session Score: {currentSession?.avg_accuracy?.toFixed(1) || 0}%
                    </div>
                </div>
            </header>

            <div className={`history-sidebar ${showHistory ? 'active' : ''}`}>
                <h3>Past Sessions</h3>
                <div className="history-list">
                    {history.length > 0 ? history.map(session => (
                        <div key={session.id} className="history-card">
                            <div className="history-date">{new Date(session.start_time).toLocaleDateString()}</div>
                            <div className="history-score">{session.avg_accuracy.toFixed(1)}% Accuracy</div>
                            <div className="history-info">{session.total_attempts} attempts</div>
                        </div>
                    )) : <p>No sessions yet. Keep practicing!</p>}
                </div>
            </div>

            <div className="level-selector-container">
                <div className="level-selector">
                    <button
                        className={`level-btn ${selectedLevel === 1 ? 'active' : ''}`}
                        onClick={() => handleLevelChange(1)}
                    >
                        Level 1: Words
                    </button>
                    <button
                        className={`level-btn ${selectedLevel === 2 ? 'active' : ''}`}
                        onClick={() => handleLevelChange(2)}
                    >
                        Level 2: Sentences
                    </button>
                    <button
                        className={`level-btn ${selectedLevel === 3 ? 'active' : ''}`}
                        onClick={() => handleLevelChange(3)}
                    >
                        Level 3: Paragraphs
                    </button>
                </div>
            </div>

            <div className={`therapy-container ${showHistory ? 'sidebar-active' : ''}`}>
                <div className="therapy-main-grid">
                    <div className="therapy-main">
                        <div className="exercise-card">
                            {currentPrompt ? (
                                <div className="exercise-content">
                                    <div className="level-badge">Level {currentPrompt.difficulty_level}: {currentPrompt.difficulty_level === 1 ? 'Words' : currentPrompt.difficulty_level === 2 ? 'Sentences' : 'Paragraphs'}</div>
                                    <span className="exercise-icon">{currentPrompt.visual_cue_icon || '🗣️'}</span>
                                    <h2 className={`target-word level-${currentPrompt.difficulty_level}`}>
                                        {showGrammar && grammarAnalysis ? (
                                            <div className="grammar-highlighted-text">
                                                {grammarAnalysis.map((item, index) => (
                                                    <div key={index} className="grammar-item">
                                                        <span
                                                            className={`grammar-word type-${item.type.toLowerCase().replace(/\s+/g, '-').replace(/[()]/g, '')}`}
                                                            title={item.explanation}
                                                        >
                                                            {item.word}
                                                        </span>
                                                        <span className="grammar-label">{item.type}</span>
                                                    </div>
                                                ))}
                                            </div>
                                        ) : (
                                            currentPrompt.text
                                        )}
                                    </h2>
                                    <p className="instruction">
                                        {currentPrompt.difficulty_level === 1 ? 'Repeat the word clearly.' :
                                            currentPrompt.difficulty_level === 2 ? 'Speak the full sentence slowly.' :
                                                'Read the story out loud clearly.'}
                                    </p>
                                </div>
                            ) : (
                                <h2>Loading Prompt...</h2>
                            )}

                            <div className="action-area">
                                <button
                                    className={`record-btn ${isRecording ? 'recording' : ''}`}
                                    onClick={isRecording ? stopRecording : startRecording}
                                    disabled={loading}
                                >
                                    {loading ? 'Analyzing...' : isRecording ? '■ Stop Recording' : '● Tap to Speak'}
                                </button>
                                {!isRecording && !feedback && (
                                    <button className="skip-btn" onClick={() => fetchNext(null, true)} disabled={loading}>
                                        ⏭️ Skip to Next
                                    </button>
                                )}
                                {(selectedLevel === 2 || selectedLevel === 3) && currentPrompt && (
                                    <button
                                        className={`grammar-btn ${showGrammar ? 'active' : ''}`}
                                        onClick={handleGrammarLearn}
                                        disabled={grammarLoading}
                                    >
                                        {grammarLoading ? 'Analyzing Grammar...' : showGrammar ? '📖 Hide Grammar' : '📚 Learn the Grammar'}
                                    </button>
                                )}
                            </div>

                            {feedback && (
                                <div className={`feedback-area ${feedback.stress_flag ? 'stressed' : ''}`}>
                                    <div className="transcription-display">
                                        <span className="label">We heard:</span>
                                        <span className="text">"{feedback.spoken_text}"</span>
                                    </div>

                                    <div className="accuracy-meter">
                                        <div className="meter-label">Accuracy</div>
                                        <div className="meter-bg">
                                            <div className="meter-fill" style={{ width: `${feedback.accuracy_score}%` }}></div>
                                        </div>
                                        <div className="meter-value">{feedback.accuracy_score}%</div>
                                    </div>

                                    {feedback.badge && (
                                        <div className="feedback-badge-container">
                                            <span className="feedback-badge-tag">{feedback.badge}</span>
                                        </div>
                                    )}

                                    <p className="feedback-message">{feedback.feedback}</p>

                                    {feedback.detailed_breakdown && (
                                        <div className="detailed-metrics-grid">
                                            <div className="metric-item">
                                                <div className="metric-header">
                                                    <span>Accuracy</span>
                                                    <span>{feedback.detailed_breakdown.accuracy}/5</span>
                                                </div>
                                                <div className="metric-bar-bg">
                                                    <div className="metric-bar-fill" style={{ width: `${(feedback.detailed_breakdown.accuracy / 5) * 100}%`, background: '#ef4444' }}></div>
                                                </div>
                                            </div>
                                            <div className="metric-item">
                                                <div className="metric-header">
                                                    <span>Flow</span>
                                                    <span>{feedback.detailed_breakdown.flow}/5</span>
                                                </div>
                                                <div className="metric-bar-bg">
                                                    <div className="metric-bar-fill" style={{ width: `${(feedback.detailed_breakdown.flow / 5) * 100}%`, background: '#3b82f6' }}></div>
                                                </div>
                                            </div>
                                            <div className="metric-item">
                                                <div className="metric-header">
                                                    <span>Rhythm</span>
                                                    <span>{feedback.detailed_breakdown.rhythm || feedback.detailed_breakdown.expression || 0}/5</span>
                                                </div>
                                                <div className="metric-bar-bg">
                                                    <div className="metric-bar-fill" style={{ width: `${((feedback.detailed_breakdown.rhythm || feedback.detailed_breakdown.expression || 0) / 5) * 100}%`, background: '#10b981' }}></div>
                                                </div>
                                            </div>
                                            <div className="metric-item">
                                                <div className="metric-header">
                                                    <span>Repetition</span>
                                                    <span>{feedback.detailed_breakdown.repetition || 5}/5</span>
                                                </div>
                                                <div className="metric-bar-bg">
                                                    <div className="metric-bar-fill" style={{ width: `${((feedback.detailed_breakdown.repetition || 5) / 5) * 100}%`, background: '#f59e0b' }}></div>
                                                </div>
                                            </div>
                                            <div className="metric-item">
                                                <div className="metric-header">
                                                    <span>Volume</span>
                                                    <span>{feedback.detailed_breakdown.volume || 0}/5</span>
                                                </div>
                                                <div className="metric-bar-bg">
                                                    <div className="metric-bar-fill" style={{ width: `${((feedback.detailed_breakdown.volume || 0) / 5) * 100}%`, background: '#ec4899' }}></div>
                                                </div>
                                            </div>
                                            <div className="metric-item">
                                                <div className="metric-header">
                                                    <span>Pause Gap</span>
                                                    <span>{feedback.detailed_breakdown.pause_gap || 0}/5</span>
                                                </div>
                                                <div className="metric-bar-bg">
                                                    <div className="metric-bar-fill" style={{ width: `${((feedback.detailed_breakdown.pause_gap || 0) / 5) * 100}%`, background: '#8b5cf6' }}></div>
                                                </div>
                                            </div>
                                            {feedback.detailed_breakdown.wpm > 0 && (
                                                <div className="metric-badges">
                                                    <div className="metric-item wpm-badge">
                                                        <span className="wpm-label">Speaking Speed:</span>
                                                        <span className="wpm-value">{feedback.detailed_breakdown.wpm} WPM</span>
                                                    </div>
                                                    <div className="metric-item volume-badge">
                                                        <span className="wpm-label">Volume Level:</span>
                                                        <span className="wpm-value">{feedback.detailed_breakdown.avg_volume} dB</span>
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    )}

                                    <div className="feedback-controls">
                                        <button className="stop-audio-btn" onClick={() => window.speechSynthesis.cancel()}>
                                            ⏹ Stop Feedback Audio
                                        </button>
                                    </div>

                                    {feedback.focus_area && (
                                        <div className="clinical-tip">
                                            <span className="tip-icon">💡</span>
                                            <p className="tip-text"><strong>Super Tip:</strong> {feedback.focus_area}</p>
                                        </div>
                                    )}

                                    {feedback.phoneme_errors?.omissions?.length > 0 && (
                                        <div className="phoneme-guidance">
                                            <h4>Try to focus on these sounds:</h4>
                                            <div className="phoneme-tags">
                                                {feedback.phoneme_errors.omissions.map((p, i) => (
                                                    <span key={i} className="phoneme-tag">{p}</span>
                                                ))}
                                            </div>
                                        </div>
                                    )}

                                    {feedback.behavioral_insights && feedback.behavioral_insights.is_distressed && (
                                        <div className="behavior-alert">
                                            <span className="behavior-icon">🧠</span>
                                            <div>
                                                <h4>Clinical Audio Insight</h4>
                                                <p>Acoustic patterns suggest elevated distress or vocal agitation (Confidence: <strong>{feedback.behavioral_insights.confidence_score}%</strong>). Consider pausing or trying a lower level.</p>
                                            </div>
                                        </div>
                                    )}

                                    <div className="adaptive-actions">
                                        <button className="next-btn" onClick={() => fetchNext()}>
                                            {feedback?.accuracy_score > 80 ? "Move Forward →" : "Try Next Word →"}
                                        </button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="therapy-sidebar-memory">
                        <div className="voice-assistant-badge">
                            <span className="pulse-dot"></span>
                            Voice Assistant Active
                        </div>
                        <div className="info-box">
                            <h3>How it works</h3>
                            <p>Our AI compares your speech pattern against the <strong>CMU Phonetic Dictionary</strong> to provide clinical-level feedback.</p>
                            <button
                                className="hear-word-btn"
                                onClick={() => speakText(currentPrompt?.text)}
                            >
                                🔊 Hear Correct Pronunciation
                            </button>
                        </div>
                        {feedback?.stress_flag && (
                            <div className="warning-box critical">
                                <span className="icon">⚠️</span>
                                <p>Low Breath Control / High Stress detected. Let's take it slow. Deep breaths!</p>
                            </div>
                        )}

                        {feedback?.clinical_alerts?.map((alert, idx) => (
                            <div key={idx} className="warning-box clinical">
                                <span className="icon">{alert.icon}</span>
                                <p>{alert.message}</p>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            <style dangerouslySetInnerHTML={{
                __html: `
                .speech-therapy-container { padding: 0; background: #fdfaf7; min-height: 100vh; color: #1e293b; font-family: 'Inter', sans-serif; display: flex; flex-direction: column; }
                .therapy-header { display: flex; justify-content: space-between; align-items: center; padding: 1rem 2rem; background: white; border-bottom: 2px solid #eef2f6; position: sticky; top: 0; z-index: 100; box-shadow: 0 4px 12px rgba(0,0,0,0.03); }
                .header-actions { display: flex; align-items: center; gap: 1.5rem; }
                .history-toggle-btn { padding: 0.6rem 1.2rem; background: #f8fafc; border: 1.5px solid #e2e8f0; border-radius: 10px; color: #64748b; font-weight: 600; cursor: pointer; transition: all 0.2s; }
                .history-toggle-btn:hover { background: #f1f5f9; color: #1e293b; }
                
                .download-report-btn { padding: 0.6rem 1.2rem; background: #3b82f6; border: none; border-radius: 10px; color: white; font-weight: 700; cursor: pointer; transition: all 0.2s; box-shadow: 0 4px 6px -1px rgba(59, 130, 246, 0.2); }
                .download-report-btn:hover { background: #2563eb; transform: translateY(-2px); box-shadow: 0 6px 12px -2px rgba(59, 130, 246, 0.3); }
                .download-report-btn:disabled { background: #94a3b8; cursor: not-allowed; transform: none; box-shadow: none; }
                
                .report-dropdown-container { position: relative; }
                .report-dropdown-menu { position: absolute; right: 0; top: calc(100% + 10px); background: white; border: 1px solid #e2e8f0; border-radius: 12px; box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1); display: flex; flex-direction: column; overflow: hidden; z-index: 200; width: 220px; }
                .report-dropdown-menu button { padding: 0.8rem 1rem; border: none; background: transparent; cursor: pointer; text-align: left; font-size: 0.95rem; font-weight: 600; color: #1e293b; transition: background 0.2s; border-bottom: 1px solid #f1f5f9; display: flex; align-items: center; gap: 0.5rem; }
                .report-dropdown-menu button:last-child { border-bottom: none; }
                .report-dropdown-menu button:hover { background: #f8fafc; color: #3b82f6; }
                
                .back-btn { padding: 0.6rem 1.2rem; background: #f1f5f9; border: none; border-radius: 8px; color: #64748b; font-weight: 600; cursor: pointer; transition: all 0.2s; }
                .back-btn:hover { background: #e2e8f0; color: #1e293b; }
                .session-stats { background: #fee2e2; color: #991b1b; padding: 0.5rem 1.5rem; border-radius: 100px; font-weight: 800; font-size: 0.9rem; }
                
                .history-sidebar { position: fixed; left: -320px; top: 80px; bottom: 0; width: 300px; background: white; border-right: 2px solid #eef2f6; padding: 1.5rem; transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); z-index: 90; overflow-y: auto; box-shadow: 4px 0 10px rgba(0,0,0,0.02); }
                .history-sidebar.active { left: 0; }
                .history-sidebar h3 { font-size: 1.1rem; color: #1e293b; margin-bottom: 1.5rem; }
                .history-card { padding: 1rem; background: #f8fafc; border-radius: 12px; margin-bottom: 1rem; border: 1px solid transparent; transition: all 0.2s; }
                .history-card:hover { border-color: #cbd5e1; background: white; }
                .history-date { font-size: 0.75rem; color: #94a3b8; margin-bottom: 0.25rem; }
                .history-score { font-weight: 700; color: #1e293b; }
                .history-info { font-size: 0.8rem; color: #64748b; }

                .therapy-main-grid { display: grid; grid-template-columns: 1fr 340px; gap: 2.5rem; max-width: 1400px; margin: 2rem auto; padding: 0 2rem; align-items: start; }
                
                @media (max-width: 1100px) {
                    .therapy-main-grid { grid-template-columns: 1fr; }
                    .therapy-sidebar-memory { position: static; width: 100%; max-width: 600px; margin: 0 auto; }
                    .therapy-container.sidebar-active { padding-left: 0; }
                }
                
                .exercise-card { background: white; border-radius: 30px; padding: 2.5rem; display: flex; flex-direction: column; align-items: center; text-align: center; border: 1px solid #f1f5f9; box-shadow: 0 20px 40px -15px rgba(0, 0, 0, 0.05); }
                
                .exercise-icon { font-size: 4rem; margin-bottom: 0.5rem; display: block; filter: drop-shadow(0 10px 15px rgba(0,0,0,0.1)); }
                .level-badge { background: #3b82f6; color: white; padding: 0.4rem 1.2rem; border-radius: 100px; font-weight: 800; font-size: 0.75rem; text-transform: uppercase; margin-bottom: 1rem; display: inline-block; letter-spacing: 0.05em; }
                .target-word { font-size: 3rem; font-weight: 900; letter-spacing: -0.05em; margin-bottom: 0.3rem; color: #1e293b; line-height: 1.1; }
                .target-word.level-2 { font-size: 2rem; max-width: 600px; }
                .target-word.level-3 { font-size: 1.4rem; font-weight: 700; max-width: 700px; line-height: 1.5; text-align: left; background: #f8fafc; padding: 1.5rem; border-radius: 20px; border: 1px solid #e2e8f0; }
                .instruction { color: #64748b; font-size: 1rem; font-weight: 500; margin-top: 0.5rem; margin-bottom: 1rem; }
                
                .action-area { margin-top: 1.5rem; width: 100%; display: flex; flex-direction: column; align-items: center; gap: 1rem; }
                .record-btn { padding: 1rem 3rem; font-size: 1.1rem; font-weight: 800; border-radius: 100px; border: none; background: #3b82f6; color: white; cursor: pointer; transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275); box-shadow: 0 10px 25px -5px rgba(59, 130, 246, 0.4); width: fit-content; }
                .record-btn:hover { transform: scale(1.05); background: #2563eb; }
                .record-btn.recording { background: #ef4444; animation: pulse-soft 2s infinite; box-shadow: 0 0 30px rgba(239, 68, 68, 0.3); }
                
                .feedback-area { margin-top: 1.5rem; width: 100%; padding: 1.5rem; background: #f8fafc; border-radius: 20px; animation: slideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1); }
                .transcription-display { background: #eff6ff; padding: 1rem; border-radius: 12px; margin-bottom: 1.5rem; border: 1px dashed #bfdbfe; text-align: left; }
                .accuracy-meter { margin-bottom: 2rem; width: 100%; }
                .meter-label { font-size: 0.85rem; color: #64748b; text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 0.5rem; text-align: center; font-weight: 800; }
                .meter-bg { width: 100%; height: 16px; background: #e2e8f0; border-radius: 100px; overflow: hidden; box-shadow: inset 0 2px 4px rgba(0,0,0,0.05); }
                .meter-fill { height: 100%; background: linear-gradient(90deg, #3b82f6, #60a5fa); transition: width 1.2s cubic-bezier(0.34, 1.56, 0.64, 1); }
                .meter-value { text-align: center; font-weight: 900; color: #3b82f6; margin-top: 0.5rem; font-size: 1.2rem; }

                .feedback-badge-container { display: flex; justify-content: center; margin-bottom: 1.5rem; }
                .feedback-badge-tag { background: #dcfce7; color: #166534; padding: 0.6rem 1.5rem; border-radius: 100px; font-weight: 800; font-size: 0.9rem; border: 1px solid #bbf7d0; box-shadow: 0 4px 12px rgba(22, 101, 52, 0.1); text-transform: uppercase; letter-spacing: 0.05em; }
                
                .detailed-metrics-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; background: white; padding: 1.5rem; border-radius: 24px; border: 1px solid #e2e8f0; margin-bottom: 2rem; text-align: left; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.02); }
                .metric-item { display: flex; flex-direction: column; gap: 0.5rem; }
                .metric-header { display: flex; justify-content: space-between; font-size: 0.85rem; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; }
                .metric-bar-bg { width: 100%; height: 8px; background: #f1f5f9; border-radius: 100px; overflow: hidden; }
                .metric-bar-fill { height: 100%; border-radius: 100px; transition: width 1.2s ease-out; }

                .metric-badges { grid-column: span 2; display: flex; gap: 1rem; justify-content: center; background: #f0fdf4; padding: 0.75rem 1rem; border-radius: 12px; border: 1px solid #dcfce7; }
                .wpm-badge, .volume-badge { display: flex; align-items: center; gap: 0.6rem; }
                .wpm-label { font-size: 0.8rem; font-weight: 800; color: #15803d; text-transform: uppercase; }
                .wpm-value { font-size: 1rem; font-weight: 900; color: #166534; }

                .feedback-message { font-size: 1.1rem; font-weight: 600; color: #334155; line-height: 1.6; margin-bottom: 2rem; }

                .clinical-tip { background: #fffbeb; border-left: 4px solid #f59e0b; padding: 1.2rem; border-radius: 0 16px 16px 0; margin-bottom: 1.5rem; text-align: left; display: flex; gap: 1rem; }
                .tip-icon { font-size: 1.4rem; }
                .tip-text { margin: 0; font-size: 0.95rem; color: #92400e; line-height: 1.6; }

                .phoneme-guidance { background: white; padding: 1.5rem; border-radius: 20px; border: 1px solid #f1f5f9; margin-bottom: 2rem; text-align: left; }
                .phoneme-guidance h4 { font-size: 0.85rem; color: #64748b; text-transform: uppercase; letter-spacing: 0.1em; margin-bottom: 1rem; font-weight: 800; }
                .phoneme-tags { display: flex; flex-wrap: wrap; gap: 0.8rem; }
                .phoneme-tag { background: #fee2e2; color: #b91c1c; padding: 0.5rem 1rem; border-radius: 10px; font-weight: 900; font-family: monospace; font-size: 1.1rem; border: 1px solid #fecaca; }
                
                .behavior-alert { background: linear-gradient(135deg, #fdf4ff 0%, #fae8ff 100%); border-left: 4px solid #d946ef; padding: 1.2rem; border-radius: 0 16px 16px 0; margin-bottom: 2rem; text-align: left; display: flex; gap: 1rem; align-items: center; box-shadow: 0 4px 6px -1px rgba(217, 70, 239, 0.1); }
                .behavior-icon { font-size: 1.8rem; }
                .behavior-alert h4 { margin: 0 0 0.3rem 0; color: #86198f; font-size: 0.9rem; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 800; }
                .behavior-alert p { margin: 0; color: #701a75; font-size: 0.95rem; line-height: 1.4; font-weight: 500;}

                .next-btn { width: 100%; padding: 1rem; background: #1e293b; color: white; border-radius: 15px; font-weight: 800; border: none; cursor: pointer; transition: all 0.3s; font-size: 1rem; }
                .next-btn:hover { background: #0f172a; transform: translateY(-2px); }

                .feedback-controls { margin-top: 1rem; display: flex; justify-content: center; }
                .stop-audio-btn { background: #fee2e2; color: #b91c1c; border: 1.5px solid #fecaca; padding: 0.6rem 1.2rem; border-radius: 12px; font-weight: 700; cursor: pointer; font-size: 0.85rem; transition: all 0.2s; box-shadow: 0 4px 6px -1px rgba(239, 68, 68, 0.1); }
                .stop-audio-btn:hover { background: #fecaca; transform: scale(1.02); box-shadow: 0 6px 10px -1px rgba(239, 68, 68, 0.2); }

                .therapy-sidebar-memory { display: flex; flex-direction: column; gap: 1.5rem; position: sticky; top: 100px; }

                .therapy-sidebar-mini { display: flex; flex-direction: column; gap: 1rem; }
                .voice-assistant-badge { background: #1e293b; color: #60a5fa; padding: 0.6rem 1.2rem; border-radius: 12px; font-size: 0.85rem; font-weight: 700; display: flex; align-items: center; gap: 0.8rem; margin-bottom: 0.5rem; }
                .pulse-dot { width: 8px; height: 8px; background: #60a5fa; border-radius: 50%; box-shadow: 0 0 10px #60a5fa; animation: pulse-blink 1.5s infinite; }
                @keyframes pulse-blink { 0% { opacity: 1; } 50% { opacity: 0.5; } 100% { opacity: 1; } }

                @keyframes alert-pulsing-glow-critical {
                    0%, 10% { box-shadow: 0 0 0px rgba(239, 68, 68, 0); transform: scale(1); }
                    30%, 50% { box-shadow: 0 0 20px rgba(239, 68, 68, 0.4); transform: scale(1.02); }
                    70%, 100% { box-shadow: 0 0 0px rgba(239, 68, 68, 0); transform: scale(1); }
                }

                @keyframes alert-pulsing-glow-clinical {
                    0%, 10% { box-shadow: 0 0 0px rgba(248, 113, 113, 0); transform: scale(1); }
                    30%, 50% { box-shadow: 0 0 20px rgba(248, 113, 113, 0.4); transform: scale(1.02); }
                    70%, 100% { box-shadow: 0 0 0px rgba(248, 113, 113, 0); transform: scale(1); }
                }
                
                .info-box, .warning-box { background: white; padding: 1.2rem; border-radius: 20px; border: 1px solid #f1f5f9; transition: all 0.3s ease; }
                .warning-box.critical { background: linear-gradient(135deg, #fff1f2 0%, #fef2f2 100%); border-color: #fca5a5; color: #991b1b; animation: alert-pulsing-glow-critical 3s infinite; }
                .warning-box.clinical { background: linear-gradient(135deg, #fff1f2 0%, #fef2f2 100%); border-color: #fca5a5; color: #991b1b; animation: alert-pulsing-glow-clinical 3s infinite; }
                .warning-box p { margin: 0; font-size: 0.9rem; font-weight: 500; line-height: 1.5; }
                .warning-box .icon { font-size: 1.4rem; display: block; margin-bottom: 0.5rem; }
                .info-box p { font-size: 0.8rem; color: #64748b; line-height: 1.5; margin: 0; }
                .hear-word-btn { width: 100%; margin-top: 0.8rem; padding: 0.6rem; background: #f0f9ff; color: #0369a1; border: 1px solid #bae6fd; border-radius: 10px; cursor: pointer; font-weight: 700; font-size: 0.8rem; }
                
                .level-selector-container { display: flex; justify-content: center; margin: 1rem 0; flex-shrink: 0; }
                .level-selector { display: flex; gap: 0.5rem; background: #f1f5f9; padding: 0.4rem; border-radius: 12px; }
                .level-btn { padding: 0.6rem 1.2rem; border: none; border-radius: 8px; background: transparent; color: #64748b; font-weight: 700; cursor: pointer; font-size: 0.85rem; }
                .level-btn.active { background: white; color: #3b82f6; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); }

                .grammar-btn { margin-top: 0.5rem; width: 100%; max-width: 250px; padding: 0.7rem 1.2rem; background: #8b5cf6; color: white; border: none; border-radius: 12px; font-weight: 700; cursor: pointer; transition: all 0.2s; font-size: 0.9rem; }
                .grammar-highlighted-text { display: flex; flex-wrap: wrap; gap: 0.75rem; justify-content: center; }
                .grammar-item { display: flex; flex-direction: column; align-items: center; gap: 0.25rem; }
                .grammar-word { padding: 4px 8px; border-radius: 8px; font-size: inherit; line-height: 1; }
                .grammar-label { font-size: 0.6rem; font-weight: 800; color: #64748b; background: #f1f5f9; padding: 2px 4px; border-radius: 4px; }
                
                .type-noun { background: #dcfce7; color: #166534; border-bottom: 2px solid #22c55e; }
                .type-verb { background: #fee2e2; color: #991b1b; border-bottom: 2px solid #ef4444; }
                .type-adjective { background: #fef9c3; color: #854d0e; border-bottom: 2px solid #eab308; }
                
                @keyframes pulse-soft { 0% { transform: scale(1); } 50% { transform: scale(1.03); } 100% { transform: scale(1); } }
                @keyframes slideUp { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }

                .therapy-loading { display: flex; justify-content: center; align-items: center; height: 100vh; background: #fdfaf7; color: #1e293b; }
                .therapy-error { text-align: center; margin: 10rem 2rem; color: #1e293b; }
                .therapy-error button { margin-top: 2rem; padding: 1rem 2.5rem; background: #1e293b; border: none; border-radius: 12px; color: white; cursor: pointer; font-weight: 700; }
                `
            }} />
        </div>
    );
};

export default SpeechTherapy;
