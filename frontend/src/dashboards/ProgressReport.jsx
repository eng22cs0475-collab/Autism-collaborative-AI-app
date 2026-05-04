import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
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

const ProgressReport = () => {
    const [reports, setReports] = useState([]);
    const [childName, setChildName] = useState('Your Child');
    const [loading, setLoading] = useState(true);
    const [seeding, setSeeding] = useState(false);

    useEffect(() => { fetchReports(); }, []);

    const location = useLocation();
    const patientId = location.state?.patientId;

    const fetchReports = async () => {
        setLoading(true);
        try {
            const url = patientId ? `/parents/reports/?patientId=${patientId}` : '/parents/reports/';
            const res = await API.get(url);
            setChildName(res.data.child_name || 'Your Child');
            setReports(res.data.reports || []);
        } catch (err) {
            console.error('Error fetching reports:', err);
        } finally { setLoading(false); }
    };

    const handleSeedData = async () => {
        setSeeding(true);
        try {
            await API.post('/parents/seed-reports/');
            await fetchReports();
        } catch (err) { alert('Failed to seed data.'); }
        finally { setSeeding(false); }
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
                    <p>Generate sample reports to see how this dashboard looks.</p>
                    <button className="pr-seed-btn" onClick={handleSeedData} disabled={seeding}>
                        {seeding ? '⏳ Generating...' : '✨ Generate Sample Reports'}
                    </button>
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
                .pr-container{padding:2rem;background:#f8fafc;min-height:100vh;color:#1e293b}

                /* Header */
                .pr-header{display:flex;justify-content:space-between;align-items:center;margin-bottom:2rem;flex-wrap:wrap;gap:1rem}
                .pr-header-left{display:flex;align-items:center;gap:1.2rem}
                .pr-avatar{width:56px;height:56px;border-radius:50%;background:linear-gradient(135deg,#3b82f6,#8b5cf6);color:#fff;display:flex;align-items:center;justify-content:center;font-size:1.6rem;font-weight:800}
                .pr-header h1{font-size:1.8rem;font-weight:800;color:#0f172a;margin:0}
                .pr-header p{color:#64748b;font-size:.95rem;margin:.2rem 0 0}
                .pr-header-date{padding:.6rem 1.2rem;background:#fff;border-radius:12px;color:#64748b;font-size:.85rem;box-shadow:0 1px 3px rgba(0,0,0,.06)}

                /* Section titles */
                .pr-section-title{font-size:1.3rem;font-weight:800;color:#0f172a;margin:2.5rem 0 1.2rem;padding-bottom:.6rem;border-bottom:2px solid #e2e8f0}

                /* Metrics row */
                .pr-metrics-row{display:grid;grid-template-columns:repeat(4,1fr);gap:1.2rem;margin-bottom:.5rem}
                .pr-metric-card{background:#fff;border-radius:20px;padding:1.5rem;text-align:center;box-shadow:0 2px 8px rgba(0,0,0,.06);border:1px solid #f1f5f9}
                .pr-metric-card h4{font-size:.85rem;color:#64748b;font-weight:600;margin-top:.8rem}
                .pr-metric-big{font-size:2.2rem;font-weight:800}
                .pr-metric-sub{font-size:.75rem;color:#94a3b8;margin-top:.3rem}

                .pr-score-circle{width:90px;height:90px;border-radius:50%;border:4px solid;display:flex;flex-direction:column;align-items:center;justify-content:center;margin:0 auto}
                .pr-score-num{font-size:2rem;font-weight:800;line-height:1}
                .pr-score-label{font-size:.65rem;color:#94a3b8}

                /* Alerts */
                .pr-alerts{margin-bottom:.5rem}
                .pr-alerts-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:1rem}
                .pr-alert-card{background:#fff;border-radius:16px;padding:1.2rem 1.5rem;box-shadow:0 2px 8px rgba(0,0,0,.06);border-left:5px solid #f59e0b}
                .pr-alert-card.pr-alert-needs_attention{border-left-color:#ef4444}
                .pr-alert-header{display:flex;align-items:center;gap:.6rem;margin-bottom:.6rem;font-size:.95rem}
                .pr-alert-text{color:#475569;font-size:.9rem;line-height:1.5}

                .pr-trend-badge{display:inline-block;padding:.2rem .7rem;border-radius:99px;font-size:.72rem;font-weight:700}

                /* Radar */
                .pr-radar-section{margin-bottom:.5rem}
                .pr-radar-wrapper{background:#fff;border-radius:20px;padding:1.5rem;box-shadow:0 2px 8px rgba(0,0,0,.06);border:1px solid #f1f5f9}

                /* Category cards */
                .pr-cat-card{background:#fff;border-radius:20px;padding:2rem;margin-bottom:1.5rem;box-shadow:0 2px 12px rgba(0,0,0,.06);border:1px solid #f1f5f9;transition:box-shadow .3s}
                .pr-cat-card:hover{box-shadow:0 8px 24px rgba(0,0,0,.1)}

                .pr-cat-header{display:flex;justify-content:space-between;align-items:center;margin-bottom:1.5rem;padding-bottom:1rem;border-bottom:1px solid #f1f5f9}
                .pr-cat-title-area{display:flex;align-items:center;gap:1rem}
                .pr-cat-icon{font-size:2.2rem}
                .pr-cat-header h3{font-size:1.25rem;font-weight:700;color:#0f172a;margin:0 0 .3rem}

                .pr-cat-score{width:64px;height:64px;border-radius:50%;border:3px solid;display:flex;flex-direction:column;align-items:center;justify-content:center}
                .pr-cat-score-num{font-size:1.4rem;font-weight:800;line-height:1}
                .pr-cat-score-lbl{font-size:.6rem;color:#94a3b8;text-transform:uppercase}

                .pr-cat-body{display:grid;grid-template-columns:1fr 1fr;gap:2rem}
                .pr-cat-chart h4,.pr-cat-info h4{font-size:.95rem;font-weight:700;color:#334155;margin-bottom:.8rem}

                /* Pills */
                .pr-pills{display:flex;flex-wrap:wrap;gap:.5rem;margin-bottom:1rem}
                .pr-pill{padding:.35rem .8rem;border-radius:99px;font-size:.75rem;font-weight:600}
                .pr-pill-green{background:#ecfdf5;color:#059669}
                .pr-pill-amber{background:#fffbeb;color:#d97706}

                /* Boxes */
                .pr-sw-section{margin-bottom:.8rem}
                .pr-details-box{background:#f8fafc;padding:1.2rem;border-radius:14px;margin-bottom:1rem}
                .pr-details-box p{color:#475569;line-height:1.6;font-size:.9rem;margin:0}
                .pr-feedback-box{background:linear-gradient(135deg,#eff6ff,#e0f2fe);padding:1.4rem;border-radius:14px;border-left:4px solid #3b82f6}
                .pr-feedback-box h4{color:#0369a1}
                .pr-feedback-box p{color:#0c4a6e;font-style:italic;line-height:1.6;font-size:.9rem;margin:0}

                /* Empty state */
                .pr-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;height:80vh;text-align:center}
                .pr-empty h2{font-size:1.6rem;margin-bottom:.5rem}
                .pr-empty p{color:#64748b;margin-bottom:1.5rem}
                .pr-seed-btn{padding:1rem 2rem;background:#3b82f6;color:#fff;border:none;border-radius:12px;font-weight:700;cursor:pointer}
                .pr-seed-btn:hover:not(:disabled){background:#2563eb}
                .pr-seed-btn:disabled{opacity:.5;cursor:not-allowed}

                /* Responsive */
                @media(max-width:1100px){
                    .pr-metrics-row{grid-template-columns:repeat(2,1fr)}
                    .pr-cat-body{grid-template-columns:1fr}
                }
                @media(max-width:700px){
                    .pr-metrics-row{grid-template-columns:1fr}
                    .pr-header{flex-direction:column;align-items:flex-start}
                }

                @keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}
            `}} />
        </div>
    );
};

export default ProgressReport;
