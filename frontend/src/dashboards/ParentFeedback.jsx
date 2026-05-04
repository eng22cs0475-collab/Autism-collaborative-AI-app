import React, { useState, useEffect } from 'react';
import API from '../api/axios';
import { useNavigate } from 'react-router-dom';

const CATEGORIES = [
    { id: 'speech', label: 'Speech Therapy', icon: '🗣️' },
    { id: 'emotion', label: 'Emotion Recognition', icon: '🎭' },
    { id: 'social', label: 'Social Skills', icon: '🤝' },
    { id: 'games', label: 'Cognitive Games', icon: '🎮' },
    { id: 'quiz', label: 'Academic Quiz', icon: '📝' },
    { id: 'study', label: 'Study Progress', icon: '📚' }
];

const FEATURES = [
    'UI Ease of Use',
    'Report Clarity',
    'Child Engagement',
    'Session Scheduling',
    'Doctor Communication',
    'Task Management'
];

const StarRating = ({ rating, setRating, label, icon, readOnly = false }) => (
    <div className="pf-star-row">
        <label>
            {icon && <span className="pf-row-icon">{icon}</span>}
            {label}
        </label>
        <div className="pf-stars">
            {[1, 2, 3, 4, 5].map((star) => (
                <button
                    key={star}
                    type="button"
                    className={`pf-star-btn ${star <= rating ? 'active' : ''}`}
                    onClick={() => !readOnly && setRating(star)}
                    disabled={readOnly}
                    style={{ cursor: readOnly ? 'default' : 'pointer' }}
                >
                    ★
                </button>
            ))}
        </div>
    </div>
);

const ParentFeedback = () => {
    const navigate = useNavigate();
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [success, setSuccess] = useState(false);
    
    // History State
    const [pastFeedback, setPastFeedback] = useState([]);
    const [viewMode, setViewMode] = useState('list'); // 'list' or 'form'

    // Form State
    const [overallRating, setOverallRating] = useState(0);
    const [moduleRatings, setModuleRatings] = useState({});
    const [featureSatisfaction, setFeatureSatisfaction] = useState([]);
    const [comments, setComments] = useState('');
    const [suggestions, setSuggestions] = useState('');

    useEffect(() => {
        const fetchFeedback = async () => {
            try {
                const res = await API.get('/parents/feedback/');
                setPastFeedback(res.data);
                if (res.data.length === 0) setViewMode('form');
            } catch (error) {
                console.error('Failed to fetch past feedback', error);
                setViewMode('form'); // Default to form if fetch fails
            } finally {
                setLoading(false);
            }
        };
        fetchFeedback();
    }, []);

    const toggleFeature = (feature) => {
        setFeatureSatisfaction(prev => 
            prev.includes(feature) ? prev.filter(f => f !== feature) : [...prev, feature]
        );
    };

    const handleModuleRating = (moduleId, rating) => {
        setModuleRatings(prev => ({ ...prev, [moduleId]: rating }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (overallRating === 0) {
            alert('Please provide an overall rating before submitting.');
            return;
        }

        setSubmitting(true);
        try {
            await API.post('/parents/feedback/', {
                overall_rating: overallRating,
                module_ratings: moduleRatings,
                feature_satisfaction: featureSatisfaction,
                comments,
                suggestions
            });
            setSuccess(true);
            setTimeout(() => {
                setSuccess(false);
                setOverallRating(0);
                setModuleRatings({});
                setFeatureSatisfaction([]);
                setComments('');
                setSuggestions('');
                
                // Fetch fresh list and switch to list view
                setLoading(true);
                API.get('/parents/feedback/').then(res => {
                    setPastFeedback(res.data);
                    setViewMode('list');
                    setLoading(false);
                });
            }, 3000);
        } catch (error) {
            console.error('Failed to submit feedback:', error);
            alert('Failed to submit feedback. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <div className="pf-container"><div style={{textAlign:'center', marginTop:'10vh'}}>Loading...</div></div>;

    if (success) return (
        <div className="pf-success-screen">
            <div className="pf-success-content">
                <div className="pf-success-icon">🎉</div>
                <h2>Thank You!</h2>
                <p>Your feedback helps us improve the platform for all children.</p>
                <button onClick={() => setSuccess(false)} className="pf-btn pf-btn-primary">
                    Return to History
                </button>
            </div>
        </div>
    );

    return (
        <div className="pf-container">
            <header className="pf-header">
                <div>
                    <h1>{viewMode === 'list' ? 'Your Past Feedback' : 'Tell Us About Your Experience'}</h1>
                    <p>{viewMode === 'list' 
                        ? 'Review the feedback you have submitted over time.' 
                        : 'Your insights directly influence how we evolve our therapies.'}</p>
                </div>
                <div style={{display:'flex', gap:'1rem'}}>
                    {viewMode === 'list' ? (
                        <button className="pf-btn pf-btn-primary" onClick={() => setViewMode('form')}>
                            + Submit New Feedback
                        </button>
                    ) : (
                        pastFeedback.length > 0 && (
                            <button className="pf-btn pf-btn-secondary" onClick={() => setViewMode('list')}>
                                View History
                            </button>
                        )
                    )}
                    <button className="pf-btn pf-btn-secondary" onClick={() => navigate('/parent')}>Back to Dashboard</button>
                </div>
            </header>

            {viewMode === 'list' ? (
                <div className="pf-history-list">
                    {pastFeedback.map(fb => (
                        <div key={fb.id} className="pf-card">
                            <div className="pf-history-header">
                                <span className="pf-history-date">
                                    📅 {new Date(fb.created_at).toLocaleDateString('en-US', {
                                        year: 'numeric', month: 'long', day: 'numeric',
                                        hour: '2-digit', minute: '2-digit'
                                    })}
                                </span>
                                <div className="pf-history-overall">
                                    <span style={{color: '#fbbf24', fontSize:'1.2rem'}}>
                                      {'★'.repeat(fb.overall_rating)}{'☆'.repeat(5 - fb.overall_rating)}
                                    </span>
                                    <span style={{marginLeft:'8px', fontWeight:'bold', color:'#334155'}}>
                                        {fb.overall_rating}/5
                                    </span>
                                </div>
                            </div>

                            {(fb.comments || fb.suggestions) && (
                                <div className="pf-history-body">
                                    {fb.comments && (
                                        <div className="pf-history-section">
                                            <h4>Detailed Feedback:</h4>
                                            <p>{fb.comments}</p>
                                        </div>
                                    )}
                                    {fb.suggestions && (
                                        <div className="pf-history-section">
                                            <h4>Suggestions:</h4>
                                            <p>{fb.suggestions}</p>
                                        </div>
                                    )}
                                </div>
                            )}

                            {fb.feature_satisfaction && fb.feature_satisfaction.length > 0 && (
                                <div className="pf-history-features">
                                    <h4>Liked Features:</h4>
                                    <div className="pf-pills" style={{marginTop:'0.5rem'}}>
                                        {fb.feature_satisfaction.map(feat => (
                                            <span key={feat} className="pf-pill-btn active" style={{cursor:'default', fontSize:'0.8rem', padding:'0.4rem 1rem'}}>
                                                <span className="pf-check">✓</span> {feat}
                                            </span>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>
                    ))}
                </div>
            ) : (
                <form onSubmit={handleSubmit} className="pf-form">
                    
                    {/* 1. Overall Rating */}
                    <section className="pf-card">
                        <div className="pf-card-header">
                            <h2>Overall Platform Rating</h2>
                            <p>How would you rate your general experience?</p>
                        </div>
                        <div className="pf-huge-stars">
                            {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                    key={star} type="button"
                                    className={`pf-huge-star ${star <= overallRating ? 'active' : ''}`}
                                    onClick={() => setOverallRating(star)}
                                >
                                    ★
                                </button>
                            ))}
                        </div>
                        <div className="pf-rating-labels">
                            <span>Needs Work</span>
                            <span style={{color: overallRating >= 4 ? '#10b981' : overallRating === 3 ? '#f59e0b' : '#64748b', fontWeight: 'bold'}}>
                                {overallRating === 5 ? 'Excellent! 🤩' : 
                                 overallRating === 4 ? 'Great 😊' : 
                                 overallRating === 3 ? 'Good 😐' : 
                                 overallRating === 2 ? 'Fair 😟' : 
                                 overallRating === 1 ? 'Poor 😞' : 'Select a rating'}
                            </span>
                            <span>Excellent</span>
                        </div>
                    </section>

                    {/* 2. Module Ratings */}
                    <section className="pf-card">
                        <div className="pf-card-header">
                            <h2>Rate Specific Modules</h2>
                            <p>Which therapies are working best for your child?</p>
                        </div>
                        <div className="pf-module-grid">
                            {CATEGORIES.map(cat => (
                                <StarRating 
                                    key={cat.id} 
                                    label={cat.label} 
                                    icon={cat.icon}
                                    rating={moduleRatings[cat.id] || 0} 
                                    setRating={(val) => handleModuleRating(cat.id, val)}
                                />
                            ))}
                        </div>
                    </section>

                    {/* 3. Feature Satisfaction */}
                    <section className="pf-card">
                        <div className="pf-card-header">
                            <h2>What features do you love?</h2>
                            <p>Select all that apply.</p>
                        </div>
                        <div className="pf-pills">
                            {FEATURES.map(feature => (
                                <button
                                    key={feature} type="button"
                                    className={`pf-pill-btn ${featureSatisfaction.includes(feature) ? 'active' : ''}`}
                                    onClick={() => toggleFeature(feature)}
                                >
                                    {featureSatisfaction.includes(feature) && <span className="pf-check">✓</span>}
                                    {feature}
                                </button>
                            ))}
                        </div>
                    </section>

                    {/* 4. Text Feedback */}
                    <div className="pf-split-row">
                        <section className="pf-card pf-flex-1">
                            <h2>Detailed Feedback</h2>
                            <textarea 
                                placeholder="What changes have you noticed in your child? How are the therapy sessions going?"
                                value={comments} onChange={(e) => setComments(e.target.value)}
                                rows={5}
                            />
                        </section>
                        
                        <section className="pf-card pf-flex-1">
                            <h2>Improvement Ideas</h2>
                            <textarea 
                                placeholder="What new features or changes would you like to see in future updates?"
                                value={suggestions} onChange={(e) => setSuggestions(e.target.value)}
                                rows={5}
                            />
                        </section>
                    </div>

                    <div className="pf-actions">
                        <button type="submit" className="pf-btn pf-btn-submit" disabled={submitting || overallRating === 0}>
                            {submitting ? 'Submitting...' : 'Submit Feedback ✨'}
                        </button>
                    </div>

                </form>
            )}

            <style dangerouslySetInnerHTML={{ __html: `
                .pf-container { padding: 2rem; background: #f8fafc; min-height: 100vh; color: #1e293b; max-width: 1000px; margin: 0 auto; }
                .pf-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 2rem; }
                .pf-header h1 { font-size: 2rem; font-weight: 800; color: #0f172a; margin: 0; }
                .pf-header p { color: #64748b; margin-top: 0.3rem; }
                
                .pf-btn { padding: 0.8rem 1.5rem; border-radius: 12px; font-weight: 600; cursor: pointer; transition: all 0.2s; border: none; }
                .pf-btn-primary { background: #3b82f6; color: white; }
                .pf-btn-primary:hover { background: #2563eb; }
                .pf-btn-secondary { background: #e2e8f0; color: #475569; }
                .pf-btn-secondary:hover { background: #cbd5e1; }
                .pf-btn-submit { background: linear-gradient(135deg, #10b981, #059669); color: white; font-size: 1.1rem; padding: 1rem 3rem; box-shadow: 0 4px 14px rgba(16, 185, 129, 0.3); }
                .pf-btn-submit:hover:not(:disabled) { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(16, 185, 129, 0.4); }
                .pf-btn-submit:disabled { opacity: 0.5; cursor: not-allowed; }

                .pf-card { background: white; border-radius: 20px; padding: 2rem; margin-bottom: 1.5rem; box-shadow: 0 4px 6px rgba(0,0,0,0.02); border: 1px solid #e2e8f0; }
                .pf-card h2 { font-size: 1.25rem; font-weight: 700; color: #0f172a; margin: 0 0 0.5rem; }
                .pf-card-header p { color: #64748b; font-size: 0.95rem; margin-bottom: 1.5rem; }

                /* Overall Rating */
                .pf-huge-stars { display: flex; justify-content: center; gap: 1rem; margin-bottom: 1rem; }
                .pf-huge-star { background: none; border: none; font-size: 4rem; color: #e2e8f0; cursor: pointer; transition: transform 0.2s; }
                .pf-huge-star:hover:not(:disabled) { transform: scale(1.1); }
                .pf-huge-star.active { color: #fbbf24; text-shadow: 0 0 20px rgba(251, 191, 36, 0.4); }
                .pf-rating-labels { display: flex; justify-content: space-between; font-size: 0.9rem; color: #94a3b8; max-width: 500px; margin: 0 auto; }

                /* Module Grid */
                .pf-module-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 1.5rem; }
                .pf-star-row { display: flex; justify-content: space-between; align-items: center; padding: 1rem; background: #f8fafc; border-radius: 12px; border: 1px solid #f1f5f9; }
                .pf-star-row label { font-weight: 600; color: #334155; display: flex; align-items: center; gap: 0.5rem; }
                .pf-stars { display: flex; gap: 0.2rem; }
                .pf-star-btn { background: none; border: none; font-size: 1.5rem; color: #e2e8f0; cursor: pointer; }
                .pf-star-btn.active { color: #fbbf24; }
                .pf-star-btn:disabled { cursor: default; }

                /* Pills */
                .pf-pills { display: flex; flex-wrap: wrap; gap: 0.8rem; }
                .pf-pill-btn { padding: 0.75rem 1.5rem; border-radius: 99px; border: 2px solid #e2e8f0; background: white; color: #64748b; font-weight: 600; cursor: pointer; transition: all 0.2s; display: flex; align-items: center; gap: 0.5rem; }
                .pf-pill-btn:hover:not(:disabled) { border-color: #cbd5e1; }
                .pf-pill-btn.active { border-color: #3b82f6; background: #eff6ff; color: #2563eb; }
                .pf-check { font-weight: bold; }

                /* Flex layouts */
                .pf-split-row { display: flex; gap: 1.5rem; margin-bottom: 1.5rem; }
                .pf-flex-1 { flex: 1; margin-bottom: 0; }
                .pf-actions { display: flex; justify-content: flex-end; padding-top: 1rem; }

                textarea { width: 100%; border: 2px solid #e2e8f0; border-radius: 12px; padding: 1rem; font-family: inherit; font-size: 1rem; color: #334155; resize: vertical; transition: border-color 0.2s; }
                textarea:focus { outline: none; border-color: #3b82f6; }

                /* Success Screen */
                .pf-success-screen { display: flex; align-items: center; justify-content: center; height: 100vh; background: #f8fafc; }
                .pf-success-content { text-align: center; background: white; padding: 4rem; border-radius: 24px; box-shadow: 0 10px 40px rgba(0,0,0,0.05); }
                .pf-success-icon { font-size: 6rem; margin-bottom: 1rem; animation: bounce 2s infinite; }
                .pf-success-content h2 { font-size: 2.5rem; color: #0f172a; margin-bottom: 1rem; }
                .pf-success-content p { color: #64748b; font-size: 1.1rem; margin-bottom: 2rem; }

                /* History List Styles */
                .pf-history-list { display: flex; flex-direction: column; gap: 1.5rem; }
                .pf-history-header { display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #f1f5f9; padding-bottom: 1rem; margin-bottom: 1rem; }
                .pf-history-date { color: #64748b; font-weight: 600; font-size: 1.1rem; }
                .pf-history-body { display: flex; gap: 1.5rem; margin-bottom: 1.5rem; }
                .pf-history-section { flex: 1; background: #f8fafc; padding: 1.5rem; border-radius: 12px; border: 1px solid #f1f5f9; }
                .pf-history-section h4 { margin: 0 0 0.5rem; color: #3b82f6; font-size: 0.9rem; text-transform: uppercase; letter-spacing: 0.5px; }
                .pf-history-section p { color: #334155; margin: 0; line-height: 1.6; }
                .pf-history-features h4 { margin: 0 0 0.5rem; color: #3b82f6; font-size: 0.9rem; text-transform: uppercase; letter-spacing: 0.5px; }

                @keyframes bounce {
                    0%, 20%, 50%, 80%, 100% { transform: translateY(0); }
                    40% { transform: translateY(-30px); }
                    60% { transform: translateY(-15px); }
                }

                @media (max-width: 768px) {
                    .pf-split-row { flex-direction: column; }
                    .pf-history-body { flex-direction: column; }
                    .pf-module-grid { grid-template-columns: 1fr; }
                    .pf-huge-star { font-size: 3rem; }
                    .pf-header { flex-direction: column; align-items: flex-start; gap: 1rem; }
                }
            `}} />
        </div>
    );
};

export default ParentFeedback;
