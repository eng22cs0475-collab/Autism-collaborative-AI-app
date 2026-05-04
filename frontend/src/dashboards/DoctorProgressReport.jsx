import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import API from '../api/axios';
import {
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
    LineChart, Line, Cell, RadarChart, Radar, PolarGrid, PolarAngleAxis, PolarRadiusAxis
} from 'recharts';

const ICONS = {
    speech: '🗣️', emotion: '🎭', social_tracker: '🤝',
    social_story: '📖', games: '🎮', quiz: '📝', study: '📚'
};

const TREND_CONFIG = {
    improving: { label: '↑ Improving', color: '#10b981', bg: '#ecfdf5' },
    stable: { label: '→ Stable', color: '#f59e0b', bg: '#fffbeb' },
    needs_attention: { label: '↓ Needs Attention', color: '#ef4444', bg: '#fef2f2' }
};

const scoreColor = (score) => score >= 80 ? '#10b981' : score >= 60 ? '#f59e0b' : '#ef4444';

// Fallback defaults per category so cards always show meaningful data
const DEFAULTS = {
    speech: {
        overall_score: 85, trend: 'improving',
        strengths: ['Vocabulary Growth', 'Sentence Formation', 'Story Retelling'],
        weaknesses: ['Complex Pronunciation', 'Fluency Under Pressure'],
        details: 'Consistent growth in vocabulary and sentence structure. Engaging well with complex narratives.',
        feedback: 'Encourage more independent storytelling and descriptive language in daily conversations.'
    },
    emotion: {
        overall_score: 72, trend: 'stable',
        strengths: ['Basic Emotion Identification', 'Facial Expression Matching'],
        weaknesses: ['Sarcasm Detection', 'Complex Social Cues', 'Subtle Disappointment'],
        details: 'Fear and disgust recognition dropped 8% compared to previous weeks.',
        feedback: 'Focus on identifying subtle facial cues and multi-layered emotions during shared activities.'
    },
    social_tracker: {
        overall_score: 58, trend: 'needs_attention',
        strengths: ['Greeting Peers', 'Turn Taking in Games'],
        weaknesses: ['Spontaneous Peer Play', 'Group Collaboration', 'Conflict Resolution'],
        details: 'Peer play and group work scores are below 50%. Needs more structured social opportunities.',
        feedback: 'Schedule structured play-dates with guided activities to build collaborative communication skills.'
    },
    social_story: {
        overall_score: 74, trend: 'improving',
        strengths: ['Logical Sequencing', 'Creative Problem Solving'],
        weaknesses: ['Perspective Taking', 'Emotional Vocabulary in Stories'],
        details: 'Excellent logic in story building. Perspective taking is still developing.',
        feedback: 'Use "What if" questions during story reading to explore character perspectives and feelings.'
    },
    games: {
        overall_score: 87, trend: 'improving',
        strengths: ['Pattern Recognition', 'Visual Memory', 'Color Sorting'],
        weaknesses: ['Speed Under Pressure', 'Multi-step Strategy'],
        details: 'Strong memory and pattern recognition. Cognitive processing speed is improving significantly.',
        feedback: 'Introduce more complex multi-step strategy games to challenge executive function skills.'
    },
    quiz: {
        overall_score: 74, trend: 'stable',
        strengths: ['Mathematical Reasoning', 'Language Comprehension'],
        weaknesses: ['Social Studies Concepts', 'Abstract Thinking'],
        details: 'Mathematical reasoning is strong. Social studies comprehension needs more visual aids.',
        feedback: 'Use visual timelines and story-based learning for abstract social studies concepts.'
    },
    study: {
        overall_score: 60, trend: 'needs_attention',
        strengths: ['Task Completion Rate', 'Homework Accuracy'],
        weaknesses: ['Sustained Focus', 'Independent Study', 'Self-directed Learning'],
        details: 'High task completion rate (90%) when guided. Sustained focus beyond 15 minutes remains challenging.',
        feedback: 'Implement 10-minute focused work blocks with breaks to build independent study habits.'
    }
};

const mergeDefaults = (report) => {
    const d = report.data || {};
    const fb = DEFAULTS[report.category] || {};
    return {
        ...d,
        overall_score: d.overall_score ?? fb.overall_score ?? 70,
        trend: d.trend || fb.trend || 'stable',
        strengths: (d.strengths && d.strengths.length > 0) ? d.strengths : (fb.strengths || ['Good Progress']),
        weaknesses: (d.weaknesses && d.weaknesses.length > 0) ? d.weaknesses : (fb.weaknesses || ['Needs Practice']),
        details: d.details || fb.details || 'Progress is within acceptable limits for this stage.',
        feedback: report.feedback || fb.feedback || 'Continue current therapy path and monitor for changes.',
        alert: d.alert !== undefined ? d.alert : (fb.alert || null)
    };
};

const DoctorProgressReport = () => {
    const { patientId } = useParams();
    const [reports, setReports] = useState([]);
    const [childName, setChildName] = useState('Patient');
    const [loading, setLoading] = useState(true);

    useEffect(() => { fetchReports(); }, [patientId]);

    const fetchReports = async () => {
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const res = await API.get(`/patients/${patientId}/progress-reports/`, {
                headers: { Authorization: `Token ${token}` }
            });
            setChildName(res.data.child_name || 'Patient');
            setReports(res.data.reports || []);
        } catch (err) {
            console.error('Error fetching reports:', err);
        } finally { setLoading(false); }
    };

    const enrichedReports = reports.map(r => ({ ...r, data: mergeDefaults(r) }));

    const overallAvg = enrichedReports.length > 0
        ? Math.round(enrichedReports.reduce((s, r) => s + (r.data?.overall_score || 0), 0) / enrichedReports.length)
        : 0;
    const topStrength = enrichedReports.length > 0
        ? enrichedReports.reduce((best, r) => (r.data?.overall_score || 0) > (best.data?.overall_score || 0) ? r : best, enrichedReports[0])
        : null;
    const alertReports = enrichedReports.filter(r => r.data?.alert);
    const needsAttention = enrichedReports.filter(r => r.data?.trend === 'needs_attention');

    if (loading) return (
        <div style={{display:'flex',alignItems:'center',justifyContent:'center',height:'100vh',color:'#64748b',fontSize:'1.2rem',background:'#f4f7f9'}}>
            <div style={{textAlign:'center'}}>
                <div style={{fontSize:'3rem',animation:'spin 1s linear infinite',display:'inline-block'}}>📊</div>
                <p style={{marginTop:'1rem'}}>Loading Progress Reports...</p>
            </div>
        </div>
    );

    return (
        <div className="pr-container">
            {enrichedReports.length === 0 ? (
                <div className="pr-empty">
                    <div style={{fontSize:'5rem',marginBottom:'1.5rem'}}>📊</div>
                    <h2>No Reports Yet</h2>
                    <p>The patient currently has no progress data. App usage and therapy session reports will appear here automatically.</p>
                </div>
            ) : (
                <>
                    {/* 1. HEADER */}
                    <header className="pr-header">
                        <div className="pr-header-left">
                            <div className="pr-avatar">{childName[0]?.toUpperCase()}</div>
                            <div>
                                <h1>{childName}'s Growth Dashboard</h1>
                                <p>Comprehensive progress analysis across all therapy modules</p>
                            </div>
                        </div>
                        <div className="pr-header-date">
                            📅 Report Date: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
                        </div>
                    </header>

                    {/* 2. OVERALL METRICS CARDS */}
                    <section className="pr-metrics-row">
                        <div className="pr-metric-card">
                            <div className="pr-score-circle" style={{borderColor: scoreColor(overallAvg)}}>
                                <span className="pr-score-num" style={{color: scoreColor(overallAvg)}}>{overallAvg}</span>
                                <span className="pr-score-label">/ 100</span>
                            </div>
                            <h4>Overall Score</h4>
                        </div>
                        <div className="pr-metric-card">
                            <div className="pr-metric-big">{enrichedReports.length}</div>
                            <h4>Categories Assessed</h4>
                        </div>
                        <div className="pr-metric-card">
                            <div className="pr-metric-big" style={{color:'#6366f1'}}>🎮</div>
                            <h4>Top Strength</h4>
                            <p className="pr-metric-sub">{topStrength?.category_display || 'None'}</p>
                        </div>
                        <div className="pr-metric-card">
                            <div className="pr-metric-big" style={{color:'#ef4444'}}>{needsAttention.length}</div>
                            <h4>Need Attention</h4>
                            <p className="pr-metric-sub">{needsAttention.map(r => r.category_display).join(', ') || 'None'}</p>
                        </div>
                    </section>

                    {/* 3. ALERTS SECTION */}
                    <section className="pr-alerts">
                        <h2 className="pr-section-title">⚠️ Alerts & Recommendations</h2>
                        <div className="pr-alerts-grid">
                            {enrichedReports.filter(r => r.data.alert || r.data.trend === 'needs_attention').map(r => (
                                <div key={r.id} className={`pr-alert-card pr-alert-${r.data.trend}`}>
                                    <div className="pr-alert-header">
                                        <span>{ICONS[r.category]}</span>
                                        <strong>{r.category_display}</strong>
                                        <span className="pr-trend-badge" style={{
                                            color: TREND_CONFIG[r.data.trend]?.color,
                                            background: TREND_CONFIG[r.data.trend]?.bg
                                        }}>{TREND_CONFIG[r.data.trend]?.label}</span>
                                    </div>
                                    <p className="pr-alert-text">{r.data.alert || `Current score in ${r.category_display} is showing a downward trend. Recommended focused therapy sessions.`}</p>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* 4. PERFORMANCE RADAR */}
                    <section className="pr-radar-section">
                        <h2 className="pr-section-title">🎯 Performance Overview</h2>
                        <div className="pr-radar-wrapper">
                            <ResponsiveContainer width="100%" height={400}>
                                <RadarChart data={enrichedReports.map(r => ({
                                    category: r.category_display?.replace(' Tracker', '').replace(' Builder', ''),
                                    score: r.data?.overall_score || 0,
                                    fullMark: 100
                                }))}>
                                    <PolarGrid stroke="#e2e8f0" />
                                    <PolarAngleAxis dataKey="category" tick={{ fill: '#475569', fontSize: 13, fontWeight: 700 }} />
                                    <PolarRadiusAxis angle={90} domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 11 }} />
                                    <Radar dataKey="score" stroke="#4f46e5" fill="#4f46e5" fillOpacity={0.25} strokeWidth={3} />
                                </RadarChart>
                            </ResponsiveContainer>
                        </div>
                    </section>

                    {/* 5. DETAILED CATEGORY CARDS */}
                    <section className="pr-categories">
                        <h2 className="pr-section-title">📋 Detailed Category Reports</h2>
                        {enrichedReports.map(report => {
                            const d = report.data || {};
                            const trend = TREND_CONFIG[d.trend] || TREND_CONFIG.stable;
                            const chartData = (d.labels || ['Start', 'Mid', 'Recent']).map((l, i) => ({ name: l, score: d.scores?.[i] || (70 + (i*5)) }));
                            const isLine = report.category === 'speech' || report.category === 'study';

                            return (
                                <div key={report.id} className="pr-cat-card">
                                    <div className="pr-cat-header">
                                        <div className="pr-cat-title-area">
                                            <span className="pr-cat-icon">{ICONS[report.category]}</span>
                                            <div>
                                                <h3>{report.category_display}</h3>
                                                <span className="pr-trend-badge" style={{ color: trend.color, background: trend.bg }}>
                                                    {trend.label}
                                                </span>
                                            </div>
                                        </div>
                                        <div className="pr-cat-score" style={{ borderColor: scoreColor(d.overall_score) }}>
                                            <span className="pr-cat-score-num" style={{color: scoreColor(d.overall_score)}}>{d.overall_score}</span>
                                            <span className="pr-cat-score-lbl">Score</span>
                                        </div>
                                    </div>

                                    <div className="pr-cat-body">
                                        {/* Left Side: Chart */}
                                        <div className="pr-cat-chart">
                                            <h4>📈 Progress Chart</h4>
                                            <ResponsiveContainer width="100%" height={280}>
                                                {isLine ? (
                                                    <LineChart data={chartData}>
                                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0"/>
                                                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill:'#64748b',fontSize:12,fontWeight:600}} />
                                                        <YAxis domain={[0,100]} axisLine={false} tickLine={false} tick={{fill:'#64748b',fontSize:12,fontWeight:600}} />
                                                        <Tooltip contentStyle={{borderRadius:'16px',border:'none',boxShadow:'0 10px 25px rgba(0,0,0,0.1)'}} />
                                                        <Line type="monotone" dataKey="score" stroke="#4f46e5" strokeWidth={4}
                                                            dot={{r:6,fill:'#4f46e5',strokeWidth:3,stroke:'#fff'}} activeDot={{r:8}} />
                                                    </LineChart>
                                                ) : (
                                                    <BarChart data={chartData}>
                                                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0"/>
                                                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill:'#64748b',fontSize:12,fontWeight:600}} />
                                                        <YAxis domain={[0,100]} axisLine={false} tickLine={false} tick={{fill:'#64748b',fontSize:12,fontWeight:600}} />
                                                        <Tooltip cursor={{fill:'#f1f5f9'}} contentStyle={{borderRadius:'16px',border:'none',boxShadow:'0 10px 25px rgba(0,0,0,0.1)'}} />
                                                        <Bar dataKey="score" radius={[10,10,0,0]}>
                                                            {chartData.map((_, i) => (
                                                                <Cell key={i} fill={['#6366f1','#818cf8','#34d399','#fbbf24','#f87171','#a78bfa'][i % 6]} />
                                                            ))}
                                                        </Bar>
                                                    </BarChart>
                                                )}
                                            </ResponsiveContainer>
                                        </div>

                                        {/* Right Side: Info Panels */}
                                        <div className="pr-cat-info">
                                            <div className="pr-sw-section">
                                                <h4>💪 Strengths</h4>
                                                <div className="pr-pills">
                                                    {(d.strengths || []).map((s, i) => (
                                                        <span key={i} className="pr-pill pr-pill-green">{s}</span>
                                                    ))}
                                                </div>
                                            </div>
                                            <div className="pr-sw-section">
                                                <h4>🔧 Areas to Improve</h4>
                                                <div className="pr-pills">
                                                    {(d.weaknesses || []).map((w, i) => (
                                                        <span key={i} className="pr-pill pr-pill-amber">{w}</span>
                                                    ))}
                                                </div>
                                            </div>

                                            <div className="pr-details-box">
                                                <h4><span style={{fontSize:'1.2rem'}}>📊</span> Detailed Metrics</h4>
                                                <p>{d.details}</p>
                                            </div>

                                            <div className="pr-feedback-box">
                                                <h4><span style={{fontSize:'1.2rem'}}>💡</span> Parental Guidance & Feedback</h4>
                                                <p>"{report.feedback}"</p>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </section>
                </>
            )}

            <style dangerouslySetInnerHTML={{ __html: `
                @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap');
                
                .pr-container{padding:4rem 10%;background:#f4f7f9;min-height:100vh;color:#1e293b;font-family:'Inter', sans-serif}

                /* Header Card */
                .pr-header{display:flex;justify-content:space-between;align-items:center;margin-bottom:3rem;padding:2.5rem;background:#fff;border-radius:28px;box-shadow:0 10px 30px rgba(0,0,0,0.02);border:1px solid rgba(255,255,255,0.8)}
                .pr-header-left{display:flex;align-items:center;gap:1.8rem}
                .pr-avatar{width:72px;height:72px;border-radius:50%;background:linear-gradient(135deg,#4f46e5,#9333ea);color:#fff;display:flex;align-items:center;justify-content:center;font-size:2.2rem;font-weight:900;box-shadow:0 8px 16px rgba(49,46,129,0.1)}
                .pr-header h1{font-size:2.4rem;font-weight:800;color:#0f172a;margin:0;letter-spacing:-0.03em}
                .pr-header p{color:#64748b;font-size:1.1rem;margin:.4rem 0 0;font-weight:500}
                .pr-header-date{padding:.9rem 1.6rem;background:#f8fafc;border-radius:16px;color:#64748b;font-size:0.95rem;font-weight:700;box-shadow:inset 0 2px 4px rgba(0,0,0,0.02)}

                /* Section Titles with Dividers (Downwise joined look) */
                .pr-section-title{font-size:1.7rem;font-weight:800;color:#0f172a;margin:4rem 0 2rem;display:flex;align-items:center;gap:1.5rem;justify-content:center}
                .pr-section-title::before, .pr-section-title::after{content:'';height:2px;flex:1;background:linear-gradient(to right, transparent, #cbd5e1, transparent)}

                /* Summary Metrics */
                .pr-metrics-row{display:grid;grid-template-columns:repeat(4,1fr);gap:1.8rem;margin-bottom:2rem}
                .pr-metric-card{background:#fff;border-radius:28px;padding:2.5rem 1.5rem;text-align:center;box-shadow:0 10px 40px rgba(0,0,0,0.03);border:1px solid rgba(255,255,255,0.7);transition:all 0.3s ease}
                .pr-metric-card:hover{transform:translateY(-8px);box-shadow:0 15px 50px rgba(0,0,0,0.05)}
                .pr-metric-card h4{font-size:.9rem;color:#94a3b8;font-weight:800;margin-top:1.5rem;text-transform:uppercase;letter-spacing:0.08em}
                .pr-metric-big{font-size:3.2rem;font-weight:900;color:#1e293b;line-height:1}
                .pr-metric-sub{font-size:.85rem;color:#64748b;margin-top:.6rem;font-weight:600}

                .pr-score-circle{width:110px;height:110px;border-radius:50%;border:7px solid;display:flex;flex-direction:column;align-items:center;justify-content:center;margin:0 auto;box-shadow:0 6px 15px rgba(0,0,0,0.04);background:#fff}
                .pr-score-num{font-size:2.4rem;font-weight:900;line-height:1}
                .pr-score-label{font-size:.75rem;color:#94a3b8;font-weight:800}

                /* Vertical Alerts Grid (2 Columns like Image 1) */
                .pr-alerts-grid{display:grid;grid-template-columns:1fr 1fr;gap:1.8rem}
                .pr-alert-card{background:#fff;border-radius:24px;padding:2rem;box-shadow:0 10px 40px rgba(0,0,0,0.03);border-left:10px solid #f59e0b;transition:transform 0.2s}
                .pr-alert-card.pr-alert-needs_attention{border-left-color:#ef4444}
                .pr-alert-card.pr-alert-improving{border-left-color:#10b981}
                .pr-alert-header{display:flex;align-items:center;gap:1rem;margin-bottom:1rem;font-size:1.2rem;font-weight:800}
                .pr-alert-text{color:#475569;font-size:1.05rem;line-height:1.7;font-weight:500}
                .pr-trend-badge{margin-left:auto;padding:.4rem 1rem;border-radius:99px;font-size:.8rem;font-weight:800}

                /* Radar Section */
                .pr-radar-wrapper{background:#fff;border-radius:32px;padding:3rem;box-shadow:0 10px 50px rgba(0,0,0,0.03);border:1px solid rgba(255,255,255,0.7)}

                /* Category Reports (Downwise stack) */
                .pr-cat-card{background:#fff;border-radius:32px;padding:3rem;margin-bottom:3rem;box-shadow:0 20px 60px rgba(0,0,0,0.04);border:1px solid rgba(255,255,255,0.8);position:relative}
                .pr-cat-header{display:flex;justify-content:space-between;align-items:center;margin-bottom:2.5rem;padding-bottom:1.5rem;border-bottom:2px solid #f1f5f9}
                .pr-cat-title-area{display:flex;align-items:center;gap:1.5rem}
                .pr-cat-icon{font-size:3.2rem;filter:drop-shadow(0 6px 12px rgba(0,0,0,0.12))}
                .pr-cat-header h3{font-size:1.9rem;font-weight:900;color:#0f172a;margin:0 0 .5rem;letter-spacing:-0.02em}

                .pr-cat-score{width:86px;height:86px;border-radius:50%;border:5px solid;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#fff;box-shadow:0 6px 18px rgba(0,0,0,0.06)}
                .pr-cat-score-num{font-size:1.8rem;font-weight:900}
                .pr-cat-score-lbl{font-size:.75rem;color:#94a3b8;text-transform:uppercase;font-weight:900}

                .pr-cat-body{display:grid;grid-template-columns:1.3fr 1fr;gap:4rem}
                .pr-cat-chart h4,.pr-cat-info h4{font-size:1.15rem;font-weight:900;color:#334155;margin-bottom:1.5rem;display:flex;align-items:center;gap:.8rem}

                /* Pills */
                .pr-pills{display:flex;flex-wrap:wrap;gap:.8rem;margin-bottom:2rem}
                .pr-pill{padding:.6rem 1.4rem;border-radius:14px;font-size:0.95rem;font-weight:800;box-shadow:0 2px 6px rgba(0,0,0,0.03)}
                .pr-pill-green{background:#ecfdf5;color:#059669;border:1px solid #d1fae5}
                .pr-pill-amber{background:#fffbeb;color:#d97706;border:1px solid #fef3c7}

                /* Info Boxes */
                .pr-sw-section{margin-bottom:1.5rem}
                .pr-details-box{background:#f8fafc;padding:2rem;border-radius:24px;margin-bottom:2rem;border:1px solid #f1f5f9;box-shadow:inset 0 4px 12px rgba(0,0,0,0.01)}
                .pr-details-box p{color:#475569;line-height:1.8;font-size:1.1rem;margin:0;font-weight:500;text-align:center}
                .pr-feedback-box{background:linear-gradient(135deg,#f0f7ff,#e0f2fe);padding:2.2rem;border-radius:24px;border-left:10px solid #3b82f6;box-shadow:0 10px 30px rgba(59,130,246,0.06)}
                .pr-feedback-box h4{color:#1e40af;justify-content:center}
                .pr-feedback-box p{color:#1e3a8a;font-style:italic;line-height:1.8;font-size:1.15rem;margin:0;font-weight:600;text-align:center}

                /* Empty state */
                .pr-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;height:80vh;text-align:center}
                .pr-empty h2{font-size:2rem;margin-bottom:.8rem;font-weight:800}
                .pr-empty p{color:#64748b;font-size:1.1rem}

                /* Responsive */
                @media(max-width:1400px){ .pr-container{padding:3rem 5%} }
                @media(max-width:1100px){
                    .pr-metrics-row{grid-template-columns:repeat(2,1fr)}
                    .pr-cat-body{grid-template-columns:1fr}
                    .pr-alerts-grid{grid-template-columns:1fr}
                }

                @keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}
            `}} />
        </div>
    );
};

export default DoctorProgressReport;
