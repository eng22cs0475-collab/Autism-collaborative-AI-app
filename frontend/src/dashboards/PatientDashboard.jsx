import React, { useState, useEffect } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import SpeechTherapy from './SpeechTherapy';
import EmotionTherapy from './EmotionTherapy';
import API from '../api/axios';

const PatientHome = ({ user, logout, navigate }) => {
    const [parentTasks, setParentTasks] = useState([]);
    const [showTasks, setShowTasks] = useState(false);
    const [loadingTasks, setLoadingTasks] = useState(false);
    const [quote, setQuote] = useState('');
    const [loadingQuote, setLoadingQuote] = useState(false);
    const [showQuoteModal, setShowQuoteModal] = useState(false);
    const [messages, setMessages] = useState([]);
    const [showMessagesModal, setShowMessagesModal] = useState(false);
    const [loadingMessages, setLoadingMessages] = useState(false);
    
    // Knowledge Centre State
    const [showKnowledgeModal, setShowKnowledgeModal] = useState(false);
    const [loadingKnowledge, setLoadingKnowledge] = useState(false);
    const [knowledgeData, setKnowledgeData] = useState(null);

    const handleDailyActivities = async () => {
        if (showTasks) { setShowTasks(false); return; }
        setLoadingTasks(true);
        try {
            const res = await API.get('/patients/parent-tasks/');
            setParentTasks(res.data);
            setShowTasks(true);
        } catch (err) {
            console.error('Could not load tasks:', err);
            setShowTasks(true);
        }
        setLoadingTasks(false);
    };

    const fetchQuote = async () => {
        setLoadingQuote(true);
        setShowQuoteModal(true);
        try {
            const res = await API.get('/patients/quote-of-the-day/');
            setQuote(res.data.quote);
        } catch (err) {
            console.error('Failed to fetch quote:', err);
            setQuote("Every small step is a great victory. Keep going!");
        }
        setLoadingQuote(false);
    };

    const fetchMessages = async () => {
        setLoadingMessages(true);
        setShowMessagesModal(true);
        try {
            const res = await API.get('/patients/messages/');
            setMessages(res.data);
        } catch (err) {
            console.error('Failed to fetch messages:', err);
        }
        setLoadingMessages(false);
    };

    const fetchKnowledgeFact = async () => {
        setLoadingKnowledge(true);
        setShowKnowledgeModal(true);
        try {
            const res = await API.get('/patients/knowledge-fact/');
            setKnowledgeData(res.data);
        } catch (err) {
            console.error('Failed to fetch knowledge fact:', err);
            setKnowledgeData({
                fact: "Did you know that reading helps your brain grow stronger every day? Keep exploring!",
                topic: "Learning Magic",
                icon: "📚"
            });
        }
        setLoadingKnowledge(false);
    };


    return (
        <div className="patient-dashboard">
            {/* Messages Modal */}
            {showMessagesModal && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
                    background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
                }} onClick={() => setShowMessagesModal(false)}>
                    <div style={{
                        background: 'white', padding: '2.5rem', borderRadius: '24px',
                        maxWidth: '600px', width: '90%', maxHeight: '80vh',
                        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
                        position: 'relative', overflow: 'hidden', display: 'flex', flexDirection: 'column'
                    }} onClick={e => e.stopPropagation()}>
                        <h2 style={{ fontSize: '1.5rem', color: '#1e293b', marginBottom: '1.5rem', fontWeight: 700 }}>Messages from your Doctor</h2>
                        
                        <div style={{ overflowY: 'auto', flex: 1, paddingRight: '0.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {loadingMessages ? (
                                <p>Loading messages...</p>
                            ) : messages.length === 0 ? (
                                <p style={{ color: '#94a3b8', textAlign: 'center', padding: '2rem' }}>No messages from your doctor yet.</p>
                            ) : (
                                messages.map((msg) => (
                                    <div key={msg.id} style={{ 
                                        background: '#f8fafc', padding: '1.2rem', borderRadius: '16px', 
                                        border: '1px solid #e2e8f0', borderLeft: '5px solid #3b82f6' 
                                    }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                                            <span style={{ fontWeight: 800, color: '#3b82f6', fontSize: '0.85rem' }}>DR. {msg.doctor_name || 'PRIMARY'}</span>
                                            <span style={{ fontSize: '0.75rem', color: '#94a3b8' }}>{new Date(msg.created_at).toLocaleString()}</span>
                                        </div>
                                        <p style={{ color: '#334155', lineHeight: 1.5, fontSize: '0.95rem' }}>{msg.message}</p>
                                    </div>
                                ))
                            )}
                        </div>
                        
                        <button 
                            onClick={() => setShowMessagesModal(false)}
                            style={{
                                marginTop: '1.5rem', background: '#3b82f6', color: 'white', border: 'none',
                                padding: '0.8rem', borderRadius: '12px', fontWeight: 600, cursor: 'pointer'
                            }}
                        >
                            Close
                        </button>
                    </div>
                </div>
            )}

            {/* Quote Modal */}
            {showQuoteModal && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
                    background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
                    animation: 'fadeIn 0.3s ease'
                }} onClick={() => setShowQuoteModal(false)}>
                    <div style={{
                        background: 'white', padding: '2.5rem', borderRadius: '24px',
                        maxWidth: '500px', width: '90%', textAlign: 'center',
                        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
                        position: 'relative', overflow: 'hidden'
                    }} onClick={e => e.stopPropagation()}>
                        <div style={{
                            position: 'absolute', top: 0, left: 0, width: '100%', height: '6px',
                            background: 'linear-gradient(to right, #60a5fa, #818cf8)'
                        }}></div>
                        
                        <span style={{ fontSize: '3rem', color: '#60a5fa', opacity: 0.3, position: 'absolute', top: '1rem', left: '1.5rem', fontFamily: 'serif' }}>"</span>
                        
                        <h3 style={{ fontSize: '1.2rem', color: '#1e293b', marginBottom: '1.5rem', fontWeight: 600 }}>Thought of the Day</h3>
                        
                        {loadingQuote ? (
                            <div style={{ padding: '2rem' }}>
                                <div className="loading-spinner"></div>
                                <p style={{ color: '#64748b', marginTop: '1rem' }}>Generating a special thought for you...</p>
                            </div>
                        ) : (
                            <p style={{ fontSize: '1.3rem', color: '#334155', lineHeight: 1.6, fontStyle: 'italic', marginBottom: '2rem' }}>
                                {quote}
                            </p>
                        )}
                        
                        <button 
                            onClick={() => setShowQuoteModal(false)}
                            style={{
                                background: '#3b82f6', color: 'white', border: 'none',
                                padding: '0.8rem 2rem', borderRadius: '12px', fontWeight: 600,
                                cursor: 'pointer', transition: 'all 0.2s'
                            }}
                            onMouseOver={e => e.currentTarget.style.transform = 'scale(1.05)'}
                            onMouseOut={e => e.currentTarget.style.transform = 'scale(1)'}
                        >
                            Thank you!
                        </button>
                    </div>
                </div>
            )}

            {/* Knowledge Modal */}
            {showKnowledgeModal && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, width: '100vw', height: '100vh',
                    background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
                    animation: 'fadeIn 0.3s ease'
                }} onClick={() => setShowKnowledgeModal(false)}>
                    <div style={{
                        background: 'white', padding: '2.5rem', borderRadius: '24px',
                        maxWidth: '500px', width: '90%', textAlign: 'center',
                        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
                        position: 'relative', overflow: 'hidden'
                    }} onClick={e => e.stopPropagation()}>
                        <div style={{
                            position: 'absolute', top: 0, left: 0, width: '100%', height: '6px',
                            background: 'linear-gradient(to right, #10b981, #34d399)'
                        }}></div>
                        
                        {loadingKnowledge ? (
                            <div style={{ padding: '2rem' }}>
                                <div className="loading-spinner" style={{ borderTopColor: '#10b981' }}></div>
                                <p style={{ color: '#64748b', marginTop: '1rem' }}>Asking our AI for a cool fact...</p>
                            </div>
                        ) : knowledgeData ? (
                            <>
                                <div style={{ fontSize: '4rem', margin: '0.5rem 0' }}>{knowledgeData.icon}</div>
                                <h3 style={{ fontSize: '1.1rem', color: '#10b981', marginBottom: '1.5rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px' }}>
                                    {knowledgeData.topic}
                                </h3>
                                
                                <p style={{ fontSize: '1.2rem', color: '#334155', lineHeight: 1.6, fontWeight: 500, marginBottom: '2rem' }}>
                                    {knowledgeData.fact}
                                </p>
                            </>
                        ) : null}
                        
                        <button 
                            onClick={() => setShowKnowledgeModal(false)}
                            style={{
                                background: '#10b981', color: 'white', border: 'none',
                                padding: '0.8rem 2rem', borderRadius: '12px', fontWeight: 600,
                                cursor: 'pointer', transition: 'all 0.2s', width: '100%'
                            }}
                            onMouseOver={e => e.currentTarget.style.transform = 'translateY(-2px)'}
                            onMouseOut={e => e.currentTarget.style.transform = 'translateY(0)'}
                        >
                            Wow, that's cool!
                        </button>
                    </div>
                </div>
            )}

            {/* Header Navigation */}
            <header className="dashboard-header">
                <div className="header-left">
                    <div className="icon-btn">🏠</div>
                    <div className="icon-btn">📊</div>
                    <h1 className="header-title">Autism Support</h1>
                </div>
                <div className="header-right">
                    <div className="profile-icon">👤</div>
                </div>
            </header>

            {/* Patient Name Greeting */}
            <div className="greeting-section">
                <h2>hello patient {user?.full_name || user?.username}! ☀️</h2>
            </div>

            {/* Main 3-Column Layout */}
            <div className="dashboard-layout">
                {/* Left Column - Dashboard */}
                <div className="column left-column">
                    <h3 className="column-title">Dashboard</h3>

                    <div className="dashboard-grid">
                        <div className="dashboard-item games">
                            <span className="item-icon">🎮</span>
                            <span className="item-label">Games</span>
                        </div>
                        <div className="dashboard-item quiz">
                            <span className="item-icon">❓</span>
                            <span className="item-label">Quiz Time</span>
                        </div>
                        <div className="dashboard-item progress">
                            <span className="item-icon">📊</span>
                            <span className="item-label">Study Progress Tracker</span>
                        </div>
                    </div>

                    <div className="todo-section">
                        <h4>To-Do List</h4>
                        <div className="todo-item" i="quote-item" style={{ cursor: 'pointer' }} onClick={fetchQuote}>
                            <span className="todo-icon">✨</span>
                            <span style={{ fontWeight: 600, color: '#2563eb' }}>Quote of the day</span>
                        </div>
                        {/* Daily Activities - clickable to expand parent tasks */}
                        <div className="todo-item" style={{ cursor: 'pointer', userSelect: 'none' }} onClick={handleDailyActivities}>
                            <span className="todo-icon">📅</span>
                            <span style={{ fontWeight: 600 }}>
                                Daily activities {loadingTasks ? '...' : (showTasks ? '▲' : '▼')}
                            </span>
                        </div>
                        {showTasks && (
                            <div style={{ paddingLeft: '1.8rem', marginTop: '4px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                                {parentTasks.length === 0 ? (
                                    <span style={{ fontSize: '0.78rem', color: '#999', fontStyle: 'italic' }}>No tasks set by parent yet.</span>
                                ) : (
                                    parentTasks.map((task, i) => (
                                        <div key={task.id} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', fontSize: '0.82rem', color: '#4a4a4a', padding: '5px 8px', background: '#f5f1ed', borderRadius: '6px' }}>
                                            <span style={{ minWidth: '20px', height: '20px', background: '#dd6b20', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontSize: '0.65rem', fontWeight: 700, flexShrink: 0 }}>{i + 1}</span>
                                            <span>{task.text}</span>
                                        </div>
                                    ))
                                )}
                            </div>
                        )}
                        
                        {/* Knowledge Centre */}
                        <div className="todo-item" i="knowledge-item" style={{ cursor: 'pointer', marginTop: '0.5rem' }} onClick={fetchKnowledgeFact}>
                            <span className="todo-icon">🧠</span>
                            <span style={{ fontWeight: 600, color: '#10b981' }}>Knowledge Centre</span>
                        </div>
                    </div>
                </div>

                {/* Middle Column - Therapy Tasks */}
                <div className="column middle-column">
                    <h3 className="column-title">Therapy Tasks</h3>

                    <div className="therapy-list">
                        <div className="therapy-item speech" onClick={() => navigate('speech-therapy')}>
                            <span className="therapy-icon">💬</span>
                            <span>Speech therapy</span>
                        </div>
                        <div className="therapy-item emotion" onClick={() => navigate('emotion-recognition')}>
                            <span className="therapy-icon">😊</span>
                            <span>AI-based Scenario-Driven Emotion Recognition</span>
                        </div>
                        <div className="therapy-item" onClick={fetchMessages}>
                            <span className="therapy-icon">📧</span>
                            <span>Message from doctor</span>
                        </div>
                        <div className="therapy-item">
                            <span className="therapy-icon">👥</span>
                            <span>Social interaction tracker &amp; booster</span>
                        </div>

                        <div className="therapy-item">
                            <span className="therapy-icon">📖</span>
                            <span>Social story builder</span>
                        </div>

                    </div>
                </div>

                {/* Right Column - Soothing Mode & Favorites */}
                <div className="column right-column">
                    <div className="soothing-section">
                        <h3 className="column-title">Soothing Mode</h3>
                        <div className="soothing-buttons">
                            <button className="soothing-btn audio">
                                <span className="btn-icon">🎵</span>
                                <span>Audio</span>
                            </button>
                            <button className="soothing-btn story">
                                <span className="btn-icon">😊</span>
                                <span>AI-based<br />Story Teller</span>
                            </button>
                        </div>
                    </div>

                    <div className="favorites-section">
                        <h3 className="column-title">Personal Favourite</h3>
                        <div className="favorites-placeholder">
                            <p>Your favorite items will appear here</p>
                        </div>
                    </div>

                    {/* Logout Button */}
                    <button className="logout-btn" onClick={logout}>Logout</button>
                </div>
            </div>
        </div>
    );
};


const PatientDashboard = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    return (
        <div className="patient-dashboard-shell">
            <Routes>
                <Route path="/" element={<PatientHome user={user} logout={logout} navigate={navigate} />} />
                <Route path="/speech-therapy" element={<SpeechTherapy />} />
                <Route path="/emotion-recognition" element={<EmotionTherapy />} />
            </Routes>

            <style dangerouslySetInnerHTML={{
                __html: `
                .patient-dashboard-shell {
                    width: 100%;
                    height: 100%;
                }
                .therapy-item.speech {
                    background: #fff5eb;
                    border-left-color: #3b82f6; 
                    box-shadow: 0 4px 6px rgba(59, 130, 246, 0.1);
                }
                .therapy-item.speech:hover {
                    background: #eff6ff;
                    border-left-color: #2563eb;
                }
                .therapy-item.emotion {
                    background: #fdf4ff;
                    border-left-color: #d946ef; 
                    box-shadow: 0 4px 6px rgba(217, 70, 239, 0.1);
                }
                .therapy-item.emotion:hover {
                    background: #faf5ff;
                    border-left-color: #c026d3;
                }
                * { margin: 0; padding: 0; box-sizing: border-box; }
                
                .patient-dashboard {
                    background: #f5f1ed;
                    min-height: 100vh;
                    font-family: 'Inter', -apple-system, sans-serif;
                    display: flex;
                    flex-direction: column;
                }

                /* Header */
                .dashboard-header {
                    background: white;
                    padding: 0.8rem 1.5rem;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
                    flex-shrink: 0;
                }

                .header-left {
                    display: flex;
                    align-items: center;
                    gap: 0.8rem;
                }

                .icon-btn {
                    font-size: 1.5rem;
                    cursor: pointer;
                    padding: 0.3rem;
                }

                .header-title {
                    font-size: 1.5rem;
                    font-weight: 700;
                    color: #2d2d2d;
                }

                .header-right {
                    display: flex;
                    gap: 0.8rem;
                }

                .profile-icon {
                    font-size: 1.6rem;
                    width: 35px;
                    height: 35px;
                    background: #e6f0ff;
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    cursor: pointer;
                }

                /* Greeting */
                .greeting-section {
                    padding: 0.8rem 1.5rem;
                    flex-shrink: 0;
                }

                .greeting-section h2 {
                    font-size: 1.5rem;
                    color: #5c2417;
                    font-weight: 700;
                    margin: 0;
                }

                /* 3-Column Layout */
                .dashboard-layout {
                    display: grid;
                    grid-template-columns: 1fr 1fr 1fr;
                    gap: 1.2rem;
                    padding: 1.2rem 1.5rem;
                    flex: 1;
                    overflow-y: auto;
                }

                .column {
                    background: white;
                    padding: 1.2rem;
                    border-radius: 12px;
                    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
                    display: flex;
                    flex-direction: column;
                    overflow-y: auto;
                    min-height: 600px; /* Ensure columns have enough breathing room */
                }

                .column-title {
                    font-size: 1.1rem;
                    font-weight: 700;
                    color: #2d2d2d;
                    margin-bottom: 0.8rem;
                    flex-shrink: 0;
                }

                /* Left Column - Dashboard */
                .left-column {
                }

                .dashboard-grid {
                    display: grid;
                    grid-template-columns: 1fr 1fr;
                    gap: 0.8rem;
                    margin-bottom: 1rem;
                    flex-shrink: 0;
                }

                .dashboard-item {
                    background: #f5f1ed;
                    padding: 1rem;
                    border-radius: 10px;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    gap: 0.4rem;
                    cursor: pointer;
                    transition: all 0.2s;
                    border: 2px solid transparent;
                    min-height: 90px;
                }

                .dashboard-item:hover {
                    background: #ead5c7;
                    border-color: #dd6b20;
                }

                .dashboard-item .item-icon {
                    font-size: 2rem;
                }

                .dashboard-item .item-label {
                    font-weight: 600;
                    color: #5c2417;
                    text-align: center;
                    font-size: 0.8rem;
                    line-height: 1.2;
                }

                .dashboard-item.progress {
                    grid-column: span 2;
                }

                .todo-section {
                    flex-shrink: 0;
                }

                .todo-section h4 {
                    font-size: 0.95rem;
                    color: #2d2d2d;
                    margin-bottom: 0.6rem;
                    font-weight: 600;
                }

                .todo-item {
                    display: flex;
                    align-items: center;
                    gap: 0.6rem;
                    padding: 0.6rem 0;
                    color: #4a4a4a;
                    font-size: 0.85rem;
                }

                .todo-icon {
                    font-size: 1.1rem;
                }

                /* Middle Column - Therapy Tasks */
                .middle-column {
                }

                .therapy-list {
                    display: flex;
                    flex-direction: column;
                    gap: 0.7rem;
                    overflow-y: auto;
                }

                .therapy-item {
                    display: flex;
                    align-items: center;
                    gap: 0.8rem;
                    padding: 0.6rem;
                    background: #f9f7f5;
                    border-radius: 8px;
                    cursor: pointer;
                    transition: all 0.2s;
                    border-left: 4px solid #dd6b20;
                    flex-shrink: 0;
                }

                .therapy-item:hover {
                    background: #f0e8e0;
                    transform: translateX(4px);
                }

                .therapy-icon {
                    font-size: 1.2rem;
                    flex-shrink: 0;
                }

                .therapy-item span:last-child {
                    color: #4a4a4a;
                    font-size: 0.8rem;
                    font-weight: 500;
                }

                /* Right Column - Soothing Mode & Favorites */
                .right-column {
                    display: flex;
                    flex-direction: column;
                    gap: 1rem;
                }

                .soothing-section {
                    flex-shrink: 0;
                }

                .soothing-buttons {
                    display: flex;
                    flex-direction: column;
                    gap: 0.6rem;
                }

                .soothing-btn {
                    padding: 0.8rem;
                    border: none;
                    border-radius: 8px;
                    cursor: pointer;
                    font-weight: 600;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    gap: 0.4rem;
                    transition: all 0.2s;
                    font-size: 0.8rem;
                    min-height: 70px;
                }

                .soothing-btn.video {
                    background: #fce7c8;
                    color: #d97706;
                }

                .soothing-btn.audio {
                    background: #fce7c8;
                    color: #d97706;
                }

                .soothing-btn.story {
                    background: #fce7c8;
                    color: #d97706;
                }

                .soothing-btn:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
                }

                .btn-icon {
                    font-size: 1.6rem;
                }

                .favorites-section {
                    flex: 1;
                    min-height: 0;
                    display: flex;
                    flex-direction: column;
                }

                .favorites-placeholder {
                    background: #f9f7f5;
                    padding: 1rem;
                    border-radius: 8px;
                    text-align: center;
                    color: #999;
                    flex: 1;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 0.85rem;
                }

                /* Logout Button */
                .logout-btn {
                    padding: 0.8rem;
                    background: #2d3748;
                    color: white;
                    border: none;
                    border-radius: 8px;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 0.2s;
                    font-size: 0.85rem;
                    flex-shrink: 0;
                }

                .logout-btn:hover {
                    background: #1a202c;
                }

                .loading-spinner {
                    width: 40px;
                    height: 40px;
                    border: 4px solid #f3f3f3;
                    border-top: 4px solid #3b82f6;
                    border-radius: 50%;
                    margin: 0 auto;
                    animation: spin 1s linear infinite;
                }

                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }

                @keyframes fadeIn {
                    from { opacity: 0; transform: scale(0.95); }
                    to { opacity: 1; transform: scale(1); }
                }

                /* Responsive */
                @media (max-width: 1200px) {
                    .dashboard-layout {
                        grid-template-columns: 1fr 1fr;
                    }
                }

                @media (max-width: 768px) {
                    .dashboard-layout {
                        grid-template-columns: 1fr;
                    }

                    .greeting-section h2 {
                        font-size: 1.2rem;
                    }
                }
            `}} />
        </div>
    );
};

export default PatientDashboard;
