import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import axios from 'axios';
import RealtimeChat from '../components/RealtimeChat';
import VideoCallModal from '../components/VideoCallModal';
import { useAuth } from '../context/AuthContext';

const PatientDetails = () => {
    const { patientId } = useParams();
    const navigate = useNavigate();
    const { user: currentUser } = useAuth();
    const [patient, setPatient] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isRecommendationsModalOpen, setIsRecommendationsModalOpen] = useState(false);
    const [isMessageModalOpen, setIsMessageModalOpen] = useState(false);
    const [messageText, setMessageText] = useState('');
    const [sendingMessage, setSendingMessage] = useState(false);
    const [recommendationsList, setRecommendationsList] = useState([]);
    const [newRecommendation, setNewRecommendation] = useState('');
    const [patientMessages, setPatientMessages] = useState([]);
    const [loadingMessages, setLoadingMessages] = useState(false);

    const [isDateModalOpen, setIsDateModalOpen] = useState(false);
    const [therapyStartDate, setTherapyStartDate] = useState('');

    const [isSevereSymptomsModalOpen, setIsSevereSymptomsModalOpen] = useState(false);
    const [severeSymptomsList, setSevereSymptomsList] = useState([]);
    const [newSevereSymptom, setNewSevereSymptom] = useState('');

    const [isViewSymptomsModalOpen, setIsViewSymptomsModalOpen] = useState(false);
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [isVideoCallOpen, setIsVideoCallOpen] = useState(false);
    const [hasAnchoredReports, setHasAnchoredReports] = useState(false);

    useEffect(() => {
        fetchPatientDetails();
    }, [patientId]);

    useEffect(() => {
        if (isMessageModalOpen) {
            fetchMessages();
        }
    }, [isMessageModalOpen]);

    const fetchMessages = async () => {
        setLoadingMessages(true);
        try {
            const token = localStorage.getItem('token');
            const response = await axios.get(
                `http://localhost:8000/api/patients/${patientId}/messages/`,
                { headers: { Authorization: `Token ${token}` } }
            );
            setPatientMessages(response.data);
        } catch (error) {
            console.error('Error fetching messages:', error);
        } finally {
            setLoadingMessages(false);
        }
    };

    const fetchPatientDetails = async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.get(
                `http://localhost:8000/api/patients/${patientId}/`,
                { headers: { Authorization: `Token ${token}` } }
            );
            setPatient(response.data);
            
            // Fetch reports to check for anchored ones
            const reportsResponse = await axios.get(
                `http://localhost:8000/api/patients/${patientId}/medical-reports/`,
                { headers: { Authorization: `Token ${token}` } }
            );
            const anchored = reportsResponse.data.some(r => r.is_anchored);
            setHasAnchoredReports(anchored);
        } catch (error) {
            console.error('Error fetching patient details:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleAddRecommendation = () => {
        if (newRecommendation.trim()) {
            setRecommendationsList([...recommendationsList, newRecommendation.trim()]);
            setNewRecommendation('');
        }
    };

    const handleRemoveRecommendation = (index) => {
        setRecommendationsList(recommendationsList.filter((_, i) => i !== index));
    };

    const handleSaveRecommendations = async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.patch(
                `http://localhost:8000/api/patients/${patientId}/`,
                { current_recommendations: recommendationsList },
                { headers: { Authorization: `Token ${token}` } }
            );
            setPatient(response.data);
            setIsRecommendationsModalOpen(false);
        } catch (error) {
            console.error('Error saving recommendations:', error);
            alert('Failed to save recommendations. Please check your connection.');
        }
    };

    const handleSaveDate = async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.patch(
                `http://localhost:8000/api/patients/${patientId}/`,
                { therapy_start_date: therapyStartDate || null },
                { headers: { Authorization: `Token ${token}` } }
            );
            setPatient(response.data);
            setIsDateModalOpen(false);
        } catch (error) {
            console.error('Error saving date:', error);
            alert('Failed to save date. Please check your connection.');
        }
    };

    const handleAddSevereSymptom = () => {
        if (newSevereSymptom.trim()) {
            setSevereSymptomsList([...severeSymptomsList, newSevereSymptom.trim()]);
            setNewSevereSymptom('');
        }
    };

    const handleRemoveSevereSymptom = (index) => {
        setSevereSymptomsList(severeSymptomsList.filter((_, i) => i !== index));
    };

    const handleSaveSevereSymptoms = async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.patch(
                `http://localhost:8000/api/patients/${patientId}/`,
                { severe_symptoms: severeSymptomsList },
                { headers: { Authorization: `Token ${token}` } }
            );
            setPatient(response.data);
            setIsSevereSymptomsModalOpen(false);
        } catch (error) {
            console.error('Error saving severe symptoms:', error);
            alert('Failed to save severe symptoms. Please check your connection.');
        }
    };

    const handleSendMessage = async () => {
        if (!messageText.trim()) return;
        setSendingMessage(true);
        try {
            const token = localStorage.getItem('token');
            await axios.post(
                `http://localhost:8000/api/patients/${patientId}/messages/`,
                { message: messageText },
                { headers: { Authorization: `Token ${token}` } }
            );
            alert('Message sent successfully!');
            setMessageText('');
            fetchMessages(); // Refresh history
            setIsMessageModalOpen(false);
        } catch (error) {
            console.error('Error sending message:', error);
            alert('Failed to send message.');
        } finally {
            setSendingMessage(false);
        }
    };


    const InfoCard = ({ title, onClick }) => (
        <div onClick={onClick} style={{
            padding: '0.65rem 0.9rem',
            background: 'white',
            borderRadius: '8px',
            boxShadow: '0 1px 4px rgba(0,0,0,0.08)',
            cursor: 'pointer',
            transition: 'all 0.2s',
            border: '1px solid #e2e8f0'
        }}
            onMouseEnter={(e) => {
                e.currentTarget.style.transform = 'translateY(-1px)';
                e.currentTarget.style.boxShadow = '0 2px 8px rgba(102,126,234,0.15)';
            }}
            onMouseLeave={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 1px 4px rgba(0,0,0,0.08)';
            }}>
            <h3 style={{
                fontSize: '0.85rem',
                fontWeight: '600',
                color: '#1a3a4a',
                margin: 0,
                lineHeight: '1.3'
            }}>{title}</h3>
        </div>
    );

    if (loading) {
        return <div style={{ padding: '2rem', textAlign: 'center' }}>Loading...</div>;
    }

    return (
        <div style={{
            height: '100vh',
            background: '#f5f1ed',
            padding: '1.2rem',
            fontFamily: "'Inter', -apple-system, sans-serif",
            overflow: 'hidden'
        }}>
            <div style={{
                maxWidth: '1400px',
                margin: '0 auto',
                height: '100%',
                display: 'flex',
                flexDirection: 'column'
            }}>
                {/* Header */}
                <div style={{ marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <button
                        onClick={() => navigate(-1)}
                        style={{
                            background: '#667eea',
                            color: 'white',
                            border: 'none',
                            padding: '0.5rem 1rem',
                            borderRadius: '6px',
                            fontWeight: '600',
                            cursor: 'pointer',
                            fontSize: '0.85rem'
                        }}
                    >
                        ← Back
                    </button>
                    <h1 style={{
                        fontSize: '1.4rem',
                        fontWeight: '800',
                        color: '#1a3a4a',
                        margin: 0
                    }}>
                        Patient Details
                    </h1>
                </div>

                {/* Two Column Layout */}
                <div style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr',
                    gap: '1.2rem',
                    flex: 1,
                    overflow: 'hidden'
                }}>
                    {/* Left Column (Basics & Clinical Actions) */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', overflow: 'auto' }}>
                        <InfoCard title={`Name: ${patient?.full_name || patient?.username || 'Loading...'}`} />
                        <InfoCard title={`Age: ${patient?.age || 'N/A'}, Address: ${patient?.doctor_city || 'N/A'}`} />
                        <InfoCard title={`Autism Stage: ${patient?.autism_stage || 'Not specified'}`} />
                        <InfoCard 
                            title="Current Recommendations and Therapy Given" 
                            onClick={() => {
                                let current = patient?.current_recommendations;
                                if (!Array.isArray(current)) {
                                    current = current ? [current] : [];
                                }
                                setRecommendationsList(current);
                                setNewRecommendation('');
                                setIsRecommendationsModalOpen(true);
                            }} 
                        />
                        <InfoCard 
                            title={`Date of Therapy Start: ${patient?.therapy_start_date || 'Not set'}`} 
                            onClick={() => {
                                setTherapyStartDate(patient?.therapy_start_date || '');
                                setIsDateModalOpen(true);
                            }}
                        />
                        <InfoCard 
                            title="View Uploaded Symptoms" 
                            onClick={() => setIsViewSymptomsModalOpen(true)}
                        />
                        <InfoCard 
                            title="Upload Severe Symptoms Action" 
                            onClick={() => {
                                let current = patient?.severe_symptoms;
                                if (!Array.isArray(current)) {
                                    current = current ? [current] : [];
                                }
                                setSevereSymptomsList(current);
                                setNewSevereSymptom('');
                                setIsSevereSymptomsModalOpen(true);
                            }}
                        />
                    </div>

                    {/* Right Column (Analysis & Communication) */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', overflow: 'auto' }}>
                        <InfoCard 
                            title="Comparison View" 
                            onClick={() => navigate(`/doctor/patient/${patientId}/comparison`)}
                        />
                        <InfoCard 
                            title={
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    Upload Prescriptions and Reports
                                    {hasAnchoredReports && <span style={{ fontSize: '0.7rem', background: '#f0fdf4', color: '#166534', padding: '2px 6px', borderRadius: '4px', border: '1px solid #bbf7d0' }}>🛡️ Blockchain Verified</span>}
                                </div>
                            } 
                            onClick={() => navigate(`/doctor/patient/${patientId}/medical-reports`)}
                        />
                        <InfoCard 
                            title="Chat Forum" 
                            onClick={() => setIsChatOpen(true)}
                        />
                        <InfoCard 
                            title="Send Message to Patient" 
                            onClick={() => setIsMessageModalOpen(true)}
                        />
                        <InfoCard 
                            title="Progress Report" 
                            onClick={() => navigate(`/parent/progress`, { state: { patientId } })}
                        />
                        <InfoCard 
                            title="Symptom Tracker Dashboard" 
                            onClick={() => navigate(`/doctor/patient/${patientId}/symptom-tracker`)}
                        />
                        <InfoCard 
                            title="Comprehensive Clinical Insights" 
                            onClick={() => navigate(`/doctor/patient/${patientId}/clinical-insights`)}
                        />
                    </div>
                </div>
            </div>

            {/* Message Modal (Restored) */}
            {isMessageModalOpen && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(15, 23, 42, 0.6)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    zIndex: 1000, padding: '1rem', backdropFilter: 'blur(4px)'
                }}>
                    <div style={{
                        background: 'white', padding: '2rem', borderRadius: '16px',
                        width: '100%', maxWidth: '500px',
                        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
                        animation: 'fadeIn 0.2s ease-out'
                    }}>
                        <h2 style={{ marginBottom: '1rem', color: '#1a3a4a' }}>Message to Patient</h2>
                        
                        <div style={{ marginBottom: '1rem', maxHeight: '200px', overflowY: 'auto', background: '#f8fafc', padding: '1rem', borderRadius: '8px' }}>
                            <h4 style={{ fontSize: '0.8rem', color: '#64748b', marginBottom: '0.5rem' }}>History:</h4>
                            {loadingMessages ? <p>Loading...</p> : patientMessages.length === 0 ? <p style={{ fontSize: '0.85rem' }}>No history</p> : (
                                <ul style={{ listStyle: 'none', padding: 0 }}>
                                    {patientMessages.map((m, i) => (
                                        <li key={i} style={{ fontSize: '0.85rem', marginBottom: '0.5rem', paddingBottom: '0.5rem', borderBottom: '1px solid #e2e8f0' }}>
                                            <strong>{new Date(m.created_at).toLocaleDateString()}:</strong> {m.message}
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>

                        <textarea
                            value={messageText}
                            onChange={(e) => setMessageText(e.target.value)}
                            placeholder="Type your message here..."
                            style={{
                                width: '100%', height: '120px', padding: '1rem', borderRadius: '8px',
                                border: '1px solid #cbd5e1', marginBottom: '1rem', fontFamily: 'inherit'
                            }}
                        />
                        
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
                            <button onClick={() => setIsMessageModalOpen(false)} style={{ padding: '0.6rem 1.2rem', background: '#f1f5f9', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>Cancel</button>
                            <button 
                                onClick={handleSendMessage} 
                                disabled={sendingMessage || !messageText.trim()}
                                style={{ 
                                    padding: '0.6rem 1.2rem', 
                                    background: '#667eea', 
                                    color: 'white', 
                                    border: 'none', 
                                    borderRadius: '6px', 
                                    cursor: 'pointer',
                                    opacity: (sendingMessage || !messageText.trim()) ? 0.7 : 1
                                }}
                            >
                                {sendingMessage ? 'Sending...' : 'Send Message'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Recommendations Modal */}
            {isRecommendationsModalOpen && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(15, 23, 42, 0.6)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    zIndex: 1000, padding: '1rem', backdropFilter: 'blur(4px)'
                }}>
                    <div style={{
                        background: 'white', padding: '2rem', borderRadius: '16px',
                        width: '100%', maxWidth: '600px',
                        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
                        animation: 'fadeIn 0.2s ease-out'
                    }}>
                        <h2 style={{ marginBottom: '0.5rem', color: '#1e293b', fontSize: '1.4rem' }}>Current Recommendations</h2>
                        <p style={{ color: '#64748b', fontSize: '0.9rem', marginBottom: '1.5rem' }}>Add individual therapy recommendations and prescribed treatments.</p>
                        
                        <div style={{ marginBottom: '1.5rem', maxHeight: '250px', overflowY: 'auto', paddingRight: '0.5rem' }}>
                            {recommendationsList.length === 0 ? (
                                <p style={{ color: '#94a3b8', fontStyle: 'italic', fontSize: '0.95rem', textAlign: 'center', padding: '2rem 0', background: '#f8fafc', borderRadius: '8px' }}>No recommendations added yet.</p>
                            ) : (
                                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                                    {recommendationsList.map((rec, idx) => (
                                        <li key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', background: '#f8fafc', padding: '1rem', borderRadius: '8px', border: '1px solid #e2e8f0', gap: '1rem' }}>
                                            <span style={{ color: '#334155', fontSize: '0.95rem', lineHeight: '1.4', wordBreak: 'break-word' }}>{rec}</span>
                                            <button onClick={() => handleRemoveRecommendation(idx)} style={{ color: '#ef4444', background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '1.4rem', padding: '0 0.5rem', marginTop: '-0.2rem' }} title="Remove item">×</button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>

                        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
                            <input
                                value={newRecommendation}
                                onChange={(e) => setNewRecommendation(e.target.value)}
                                style={{
                                    flex: 1, padding: '0.8rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1',
                                    fontFamily: 'inherit', fontSize: '0.95rem', backgroundColor: '#fff'
                                }}
                                placeholder="Enter recommendation and therapy given..."
                                onKeyPress={(e) => { if (e.key === 'Enter') handleAddRecommendation(); }}
                            />
                            <button
                                onClick={handleAddRecommendation}
                                style={{
                                    padding: '0 1.5rem', background: '#e2e8f0', color: '#1e293b',
                                    border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '600',
                                    transition: 'background 0.2s'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.background = '#cbd5e1'}
                                onMouseLeave={(e) => e.currentTarget.style.background = '#e2e8f0'}
                            >
                                + Add
                            </button>
                        </div>
                        
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
                            <button
                                onClick={() => setIsRecommendationsModalOpen(false)}
                                style={{
                                    padding: '0.75rem 1.5rem', background: 'transparent',
                                    color: '#64748b', border: '1px solid #cbd5e1',
                                    borderRadius: '8px', cursor: 'pointer', fontWeight: '600',
                                    transition: 'all 0.2s'
                                }}
                                onMouseEnter={(e) => { e.currentTarget.style.background = '#f1f5f9'; e.currentTarget.style.color = '#334155'; }}
                                onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#64748b'; }}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleSaveRecommendations}
                                style={{
                                    padding: '0.75rem 1.5rem', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                                    color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer',
                                    fontWeight: '600', transition: 'all 0.2s',
                                    boxShadow: '0 4px 6px rgba(102, 126, 234, 0.25)'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-1px)'}
                                onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                            >
                                Save Updates
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Therapy Date Modal */}
            {isDateModalOpen && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(15, 23, 42, 0.6)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    zIndex: 1000, padding: '1rem', backdropFilter: 'blur(4px)'
                }}>
                    <div style={{
                        background: 'white', padding: '2rem', borderRadius: '16px',
                        width: '100%', maxWidth: '400px',
                        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
                        animation: 'fadeIn 0.2s ease-out'
                    }}>
                        <h2 style={{ marginBottom: '0.5rem', color: '#1e293b', fontSize: '1.4rem' }}>Therapy Start Date</h2>
                        <p style={{ color: '#64748b', fontSize: '0.9rem', marginBottom: '1.5rem' }}>Select the date when this patient's therapy officially started.</p>
                        
                        <div style={{ marginBottom: '1.5rem' }}>
                            <input
                                type="date"
                                value={therapyStartDate}
                                onChange={(e) => setTherapyStartDate(e.target.value)}
                                style={{
                                    width: '100%', padding: '0.8rem 1rem', borderRadius: '8px', border: '1px solid #cbd5e1',
                                    fontFamily: 'inherit', fontSize: '1rem', backgroundColor: '#fff', color: '#334155'
                                }}
                            />
                        </div>
                        
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
                            <button
                                onClick={() => setIsDateModalOpen(false)}
                                style={{
                                    padding: '0.75rem 1.5rem', background: 'transparent',
                                    color: '#64748b', border: '1px solid #cbd5e1',
                                    borderRadius: '8px', cursor: 'pointer', fontWeight: '600',
                                    transition: 'all 0.2s'
                                }}
                                onMouseEnter={(e) => { e.currentTarget.style.background = '#f1f5f9'; e.currentTarget.style.color = '#334155'; }}
                                onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#64748b'; }}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleSaveDate}
                                style={{
                                    padding: '0.75rem 1.5rem', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                                    color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer',
                                    fontWeight: '600', transition: 'all 0.2s',
                                    boxShadow: '0 4px 6px rgba(102, 126, 234, 0.25)'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-1px)'}
                                onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                            >
                                Save Date
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Severe Symptoms Modal */}
            {isSevereSymptomsModalOpen && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(15, 23, 42, 0.6)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    zIndex: 1000, padding: '1rem', backdropFilter: 'blur(4px)'
                }}>
                    <div style={{
                        background: 'white', padding: '2rem', borderRadius: '16px',
                        width: '100%', maxWidth: '600px',
                        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
                        animation: 'fadeIn 0.2s ease-out'
                    }}>
                        <h2 style={{ marginBottom: '0.5rem', color: '#b91c1c', fontSize: '1.4rem' }}>Upload Severe Symptoms Action</h2>
                        <p style={{ color: '#64748b', fontSize: '0.9rem', marginBottom: '1.5rem' }}>Track extreme behavioral symptoms or red flags requiring immediate clinical review.</p>
                        
                        <div style={{ marginBottom: '1.5rem', maxHeight: '250px', overflowY: 'auto', paddingRight: '0.5rem' }}>
                            {severeSymptomsList.length === 0 ? (
                                <p style={{ color: '#94a3b8', fontStyle: 'italic', fontSize: '0.95rem', textAlign: 'center', padding: '2rem 0', background: '#fef2f2', borderRadius: '8px' }}>No severe symptoms logged yet.</p>
                            ) : (
                                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                                    {severeSymptomsList.map((rec, idx) => (
                                        <li key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', background: '#fef2f2', padding: '1rem', borderRadius: '8px', border: '1px solid #fecaca', gap: '1rem' }}>
                                            <span style={{ color: '#7f1d1d', fontSize: '0.95rem', lineHeight: '1.4', wordBreak: 'break-word', fontWeight: '500' }}>{rec}</span>
                                            <button onClick={() => handleRemoveSevereSymptom(idx)} style={{ color: '#dc2626', background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '1.4rem', padding: '0 0.5rem', marginTop: '-0.2rem' }} title="Remove item">×</button>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>

                        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem' }}>
                            <input
                                value={newSevereSymptom}
                                onChange={(e) => setNewSevereSymptom(e.target.value)}
                                style={{
                                    flex: 1, padding: '0.8rem 1rem', borderRadius: '8px', border: '1px solid #fca5a5',
                                    fontFamily: 'inherit', fontSize: '0.95rem', backgroundColor: '#fff'
                                }}
                                placeholder="Enter severe symptom details..."
                                onKeyPress={(e) => { if (e.key === 'Enter') handleAddSevereSymptom(); }}
                            />
                            <button
                                onClick={handleAddSevereSymptom}
                                style={{
                                    padding: '0 1.5rem', background: '#fee2e2', color: '#b91c1c',
                                    border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '600',
                                    transition: 'background 0.2s'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.background = '#fecaca'}
                                onMouseLeave={(e) => e.currentTarget.style.background = '#fee2e2'}
                            >
                                + Add
                            </button>
                        </div>
                        
                        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '1rem' }}>
                            <button
                                onClick={() => setIsSevereSymptomsModalOpen(false)}
                                style={{
                                    padding: '0.75rem 1.5rem', background: 'transparent',
                                    color: '#64748b', border: '1px solid #cbd5e1',
                                    borderRadius: '8px', cursor: 'pointer', fontWeight: '600',
                                    transition: 'all 0.2s'
                                }}
                                onMouseEnter={(e) => { e.currentTarget.style.background = '#f1f5f9'; e.currentTarget.style.color = '#334155'; }}
                                onMouseLeave={(e) => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = '#64748b'; }}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleSaveSevereSymptoms}
                                style={{
                                    padding: '0.75rem 1.5rem', background: 'linear-gradient(135deg, #ef4444 0%, #b91c1c 100%)',
                                    color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer',
                                    fontWeight: '600', transition: 'all 0.2s',
                                    boxShadow: '0 4px 6px rgba(239, 68, 68, 0.25)'
                                }}
                                onMouseEnter={(e) => e.currentTarget.style.transform = 'translateY(-1px)'}
                                onMouseLeave={(e) => e.currentTarget.style.transform = 'translateY(0)'}
                            >
                                Save Updates
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* View Uploaded Symptoms Modal */}
            {isViewSymptomsModalOpen && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
                    background: 'rgba(15, 23, 42, 0.6)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    zIndex: 1000, padding: '1rem', backdropFilter: 'blur(4px)'
                }}>
                    <div style={{
                        background: 'white', padding: '2.5rem 2rem', borderRadius: '16px',
                        width: '100%', maxWidth: '400px', textAlign: 'center',
                        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
                        animation: 'fadeIn 0.2s ease-out'
                    }}>
                        <h2 style={{ marginBottom: '0.5rem', color: '#1e293b', fontSize: '1.4rem' }}>Uploaded Symptoms</h2>
                        <p style={{ color: '#64748b', fontSize: '0.95rem', marginBottom: '1.5rem', lineHeight: '1.5' }}>
                            Severe symptoms uploaded for this patient:
                        </p>
                        
                        <div style={{ marginBottom: '1.5rem', maxHeight: '250px', overflowY: 'auto', paddingRight: '0.5rem', textAlign: 'left' }}>
                            {(!patient?.severe_symptoms || patient.severe_symptoms.length === 0) ? (
                                <div style={{ textAlign: 'center', padding: '2rem 0', background: '#f8fafc', borderRadius: '8px' }}>
                                    <div style={{ fontSize: '3rem', marginBottom: '1rem', color: '#cbd5e1' }}>📂</div>
                                    <p style={{ color: '#94a3b8', fontStyle: 'italic', fontSize: '0.95rem', margin: 0 }}>No severe symptoms uploaded yet.</p>
                                </div>
                            ) : (
                                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                                    {patient.severe_symptoms.map((symptom, idx) => (
                                        <li key={idx} style={{ 
                                            background: '#fef2f2', padding: '1rem', borderRadius: '8px', 
                                            border: '1px solid #fecaca', borderLeft: '4px solid #ef4444' 
                                        }}>
                                            <span style={{ color: '#7f1d1d', fontSize: '0.95rem', lineHeight: '1.4', wordBreak: 'break-word', fontWeight: '500' }}>
                                                {symptom}
                                            </span>
                                        </li>
                                    ))}
                                </ul>
                            )}
                        </div>

                        <button
                            onClick={() => setIsViewSymptomsModalOpen(false)}
                            style={{
                                padding: '0.75rem 2rem', background: '#e2e8f0',
                                color: '#1e293b', border: 'none',
                                borderRadius: '8px', cursor: 'pointer', fontWeight: '600',
                                transition: 'all 0.2s'
                            }}
                            onMouseEnter={(e) => e.currentTarget.style.background = '#cbd5e1'}
                            onMouseLeave={(e) => e.currentTarget.style.background = '#e2e8f0'}
                        >
                            Close
                        </button>
                    </div>
                </div>
            )}

            {/* Realtime Chat Component */}
            {isChatOpen && (
                <RealtimeChat 
                    patientId={patientId} 
                    onClose={() => setIsChatOpen(false)}
                    currentUser={currentUser}
                />
            )}

            {/* Video Call Component */}
            {isVideoCallOpen && (
                <VideoCallModal 
                    roomName={`AutismCare_Emergency_${patientId}_${currentUser.id}`}
                    onClose={() => setIsVideoCallOpen(false)}
                    userName={currentUser.full_name || currentUser.username}
                />
            )}
        </div>
    );
};

export default PatientDetails;
