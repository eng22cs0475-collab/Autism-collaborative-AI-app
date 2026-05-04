import React from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const SymptomTracker = () => {
    const navigate = useNavigate();

    // High-fidelity Clinical Dummy Data
    const symptomLogs = [
        { id: 1, date: '2026-03-25', time: '14:30', type: 'Severe', name: 'Sensory Overload', details: 'Covered ears and screamed for 5 minutes in a crowded mall. Required deep pressure to calm down.', severity: 'critical' },
        { id: 2, date: '2026-03-24', time: '10:15', type: 'Behavioral', name: 'Improved Eye Contact', details: 'Maintained 3-second eye contact during "Hello" greeting. Significant milestone.', severity: 'positive' },
        { id: 3, date: '2026-03-23', time: '18:45', type: 'Repetitive', name: 'Hand Flapping', details: 'Increased flapping noted during transition to bedtime. Likely due to fatigue.', severity: 'moderate' },
        { id: 4, date: '2026-03-22', time: '12:00', type: 'Communication', name: 'New Word Used', details: 'Successfully requested "Water" using the PECS card independently.', severity: 'positive' },
        { id: 5, date: '2026-03-21', time: '15:20', type: 'Severe', name: 'Aggression (Mild)', details: 'Pushed a peer during sharing activity. Triggered by toy being taken away.', severity: 'critical' },
    ];

    const chartData = [
        { name: 'Mon', count: 2 },
        { name: 'Tue', count: 4 },
        { name: 'Wed', count: 1 },
        { name: 'Thu', count: 3 },
        { name: 'Fri', count: 5 },
        { name: 'Sat', count: 2 },
        { name: 'Sun', count: 0 },
    ];

    const getSeverityStyles = (severity) => {
        switch(severity) {
            case 'critical': return { bg: '#fef2f2', border: '#ef4444', color: '#b91c1c', icon: '🚨' };
            case 'positive': return { bg: '#f0fdf4', border: '#22c55e', color: '#166534', icon: '⭐' };
            case 'moderate': return { bg: '#fffbeb', border: '#f59e0b', color: '#92400e', icon: '⚠️' };
            default: return { bg: '#f8fafc', border: '#cbd5e1', color: '#475569', icon: '📝' };
        }
    };

    return (
        <div className="st-container">
            <header className="st-header">
                <button onClick={() => window.history.back()} className="st-back-btn">← Back</button>
                <div className="st-title-area">
                    <h1>Symptom Tracker Dashboard</h1>
                    <p>Clinical observation history and behavioral trends</p>
                </div>
            </header>

            <div className="st-content">
                {/* Left Column: Timeline */}
                <div className="st-timeline-section">
                    <h2 className="st-section-title">🕒 Recent Observations</h2>
                    <div className="st-logs">
                        {symptomLogs.map(log => {
                            const style = getSeverityStyles(log.severity);
                            return (
                                <div key={log.id} className="st-log-card" style={{ borderLeftColor: style.border }}>
                                    <div className="st-log-header">
                                        <span className="st-log-icon">{style.icon}</span>
                                        <div className="st-log-meta">
                                            <span className="st-log-type" style={{ color: style.color }}>{log.type}</span>
                                            <h3>{log.name}</h3>
                                        </div>
                                        <span className="st-log-date">{log.date} | {log.time}</span>
                                    </div>
                                    <p className="st-log-details">{log.details}</p>
                                    <div className="st-log-footer">
                                        <button className="st-action-btn">Flag for Review</button>
                                        <button className="st-action-btn">Add Note</button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Right Column: Insights */}
                <div className="st-insights-section">
                    <div className="st-chart-card">
                        <h3>Symptom Frequency (This Week)</h3>
                        <div style={{ height: '220px', marginTop: '1.5rem' }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={chartData}>
                                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                                    <YAxis axisLine={false} tickLine={false} tick={{fill: '#64748b', fontSize: 12}} />
                                    <Tooltip cursor={{fill: '#f1f5f9'}} contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)'}} />
                                    <Bar dataKey="count" fill="#6366f1" radius={[6, 6, 0, 0]} barSize={24} />
                                </BarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>

                    <div className="st-summary-card">
                        <h3>Clinical Summary</h3>
                        <div className="st-stat-row">
                            <div className="st-stat">
                                <span className="st-stat-val" style={{ color: '#ef4444' }}>2</span>
                                <span className="st-stat-lbl">Severe Incidents</span>
                            </div>
                            <div className="st-stat">
                                <span className="st-stat-val" style={{ color: '#22c55e' }}>3</span>
                                <span className="st-stat-lbl">Positive Milestones</span>
                            </div>
                        </div>
                        <div className="st-alert-box">
                            <strong>💡 Insights:</strong> Severe incidents decreased by 15% compared to last week. Sensory sensitivity remains the primary trigger.
                        </div>
                    </div>
                </div>
            </div>

            <style dangerouslySetInnerHTML={{ __html: `
                .st-container { padding: 2.5rem; background: #f8fafc; min-height: 100vh; font-family: 'Inter', sans-serif; color: #1e293b; }
                
                .st-header { display: flex; align-items: center; gap: 2rem; margin-bottom: 3rem; }
                .st-back-btn { padding: 0.6rem 1.2rem; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; cursor: pointer; font-weight: 600; color: #64748b; transition: all 0.2s; }
                .st-back-btn:hover { background: #f1f5f9; color: #1e293b; }
                
                .st-title-area h1 { font-size: 2rem; font-weight: 800; color: #0f172a; margin: 0; }
                .st-title-area p { color: #64748b; margin-top: 0.3rem; font-size: 1rem; }

                .st-content { display: grid; grid-template-columns: 1.5fr 1fr; gap: 2.5rem; }
                .st-section-title { font-size: 1.4rem; font-weight: 800; margin-bottom: 1.5rem; border-bottom: 2px solid #e2e8f0; padding-bottom: 0.6rem; }

                .st-logs { display: flex; flex-direction: column; gap: 1.2rem; }
                .st-log-card { background: #fff; padding: 1.5rem; border-radius: 20px; box-shadow: 0 4px 6px rgba(0,0,0,0.02); border: 1px solid #f1f5f9; border-left: 6px solid #cbd5e1; }
                
                .st-log-header { display: flex; align-items: flex-start; gap: 1rem; margin-bottom: 1rem; }
                .st-log-icon { font-size: 1.6rem; }
                .st-log-meta { flex: 1; }
                .st-log-meta h3 { font-size: 1.1rem; font-weight: 700; margin: 0.1rem 0 0; color: #0f172a; }
                .st-log-type { font-size: 0.75rem; font-weight: 800; text-transform: uppercase; letter-spacing: 0.05em; }
                .st-log-date { font-size: 0.85rem; color: #94a3b8; font-weight: 500; }

                .st-log-details { font-size: 0.95rem; line-height: 1.6; color: #475569; margin-bottom: 1.2rem; }
                
                .st-log-footer { display: flex; gap: 0.8rem; border-top: 1px solid #f1f5f9; padding-top: 1rem; }
                .st-action-btn { padding: 0.4rem 0.8rem; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; font-size: 0.8rem; font-weight: 600; color: #64748b; cursor: pointer; transition: 0.2s; }
                .st-action-btn:hover { background: #eff6ff; color: #2563eb; border-color: #bfdbfe; }

                /* Insights Column */
                .st-chart-card, .st-summary-card { background: #fff; padding: 2rem; border-radius: 24px; border: 1px solid #f1f5f9; box-shadow: 0 4px 20px rgba(0,0,0,0.03); margin-bottom: 2rem; }
                .st-chart-card h3, .st-summary-card h3 { font-size: 1.1rem; font-weight: 800; color: #0f172a; margin: 0; }
                
                .st-stat-row { display: flex; gap: 1.5rem; margin: 2rem 0; border-top: 2px dashed #f1f5f9; border-bottom: 2px dashed #f1f5f9; padding: 1.5rem 0; }
                .st-stat { flex: 1; text-align: center; }
                .st-stat-val { font-size: 2.2rem; font-weight: 800; display: block; line-height: 1; }
                .st-stat-lbl { font-size: 0.8rem; color: #94a3b8; font-weight: 600; text-transform: uppercase; margin-top: 0.4rem; display: block; }

                .st-alert-box { background: #eff6ff; padding: 1.2rem; border-radius: 16px; font-size: 0.9rem; line-height: 1.6; color: #1e40af; border: 1px solid #dbeafe; }

                @media (max-width: 1000px) { .st-content { grid-template-columns: 1fr; } }
            `}} />
        </div>
    );
};

export default SymptomTracker;
