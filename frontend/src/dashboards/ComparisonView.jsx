import React from 'react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer, Tooltip } from 'recharts';

const ComparisonView = () => {
    // High-fidelity Clinical Comparison Data
    const comparisonData = [
        { subject: 'Speech', baseline: 40, current: 75, fullMark: 100 },
        { subject: 'Social', baseline: 20, current: 35, fullMark: 100 },
        { subject: 'Interests', baseline: 80, current: 85, fullMark: 100 },
        { subject: 'Emotion', baseline: 30, current: 72, fullMark: 100 },
        { subject: 'Cognitive', baseline: 65, current: 90, fullMark: 100 },
        { subject: 'Motor', baseline: 50, current: 55, fullMark: 100 },
    ];

    const growthMetrics = [
        { category: 'Speech & Language', change: '+87%', status: 'Significant Improvement', color: '#10b981' },
        { category: 'Social Interaction', change: '+75%', status: 'Improving Slowly', color: '#f59e0b' },
        { category: 'Emotion Recognition', change: '+140%', status: 'Breakthrough Progress', color: '#8b5cf6' },
        { category: 'Cognitive Engagement', change: '+38%', status: 'Steady Growth', color: '#3b82f6' },
    ];

    return (
        <div className="cv-container">
            <header className="cv-header">
                <button onClick={() => window.history.back()} className="cv-back-btn">← Back</button>
                <div className="cv-title-area">
                    <h1>Progress Comparison View</h1>
                    <p>Comparing baseline (Jan 2026) vs current performance (Mar 2026)</p>
                </div>
            </header>

            <div className="cv-content">
                {/* Left Side: Visual Radar Comparison */}
                <div className="cv-chart-section">
                    <div className="cv-chart-card">
                        <div className="cv-chart-header">
                            <h2>📊 Comparative Radar Analysis</h2>
                            <div className="cv-legend">
                                <span className="cv-legend-item"><i className="cv-dot baseline"></i> Baseline (Jan)</span>
                                <span className="cv-legend-item"><i className="cv-dot current"></i> Current (Mar)</span>
                            </div>
                        </div>
                        <div style={{ height: '400px', width: '100%', marginTop: '2rem' }}>
                            <ResponsiveContainer width="100%" height="100%">
                                <RadarChart cx="50%" cy="50%" outerRadius="80%" data={comparisonData}>
                                    <PolarGrid stroke="#e2e8f0" />
                                    <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 13, fontWeight: 600 }} />
                                    <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                                    <Radar name="Baseline" dataKey="baseline" stroke="#94a3b8" fill="#94a3b8" fillOpacity={0.2} />
                                    <Radar name="Current" dataKey="current" stroke="#4f46e5" fill="#4f46e5" fillOpacity={0.4} />
                                    <Tooltip contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 8px 24px rgba(0,0,0,0.12)' }} />
                                </RadarChart>
                            </ResponsiveContainer>
                        </div>
                    </div>
                </div>

                {/* Right Side: Growth Tables & Insights */}
                <div className="cv-insights-section">
                    <h2 className="cv-section-title">📈 Growth Indicators</h2>
                    <div className="cv-metrics-list">
                        {growthMetrics.map((m, idx) => (
                            <div key={idx} className="cv-metric-row">
                                <div className="cv-metric-info">
                                    <span className="cv-metric-cat">{m.category}</span>
                                    <span className="cv-metric-status">{m.status}</span>
                                </div>
                                <div className="cv-metric-change" style={{ color: m.color }}>{m.change}</div>
                            </div>
                        ))}
                    </div>

                    <div className="cv-analysis-box">
                        <h3>Clinical Interpretation</h3>
                        <p>The patient has shown <strong>exceptional growth in Emotion Recognition</strong> (+140\%), likely due to consistent use of the "Magic Mirror" therapy module. Speech and Language are also pacing ahead of targets. Social Interaction remains the primary area for clinical focus in the coming quarter.</p>
                        <div className="cv-recommendation">
                            <strong>Recommendation:</strong> Increase daily social scenario sessions by 10 minutes to capitalize on current cognitive momentum.
                        </div>
                    </div>
                </div>
            </div>

            <style dangerouslySetInnerHTML={{ __html: `
                .cv-container { padding: 2.5rem; background: #f4f7f9; min-height: 100vh; font-family: 'Inter', sans-serif; color: #0f172a; }
                
                .cv-header { display: flex; align-items: center; gap: 2rem; margin-bottom: 3rem; }
                .cv-back-btn { padding: 0.6rem 1.2rem; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; cursor: pointer; font-weight: 700; color: #64748b; transition: all 0.2s; box-shadow: 0 2px 4px rgba(0,0,0,0.04); }
                .cv-back-btn:hover { background: #f8fafc; color: #0f172a; transform: translateX(-2px); }
                
                .cv-title-area h1 { font-size: 2.2rem; font-weight: 900; color: #0f172a; margin: 0; letter-spacing: -0.02em; }
                .cv-title-area p { color: #64748b; margin-top: 0.4rem; font-size: 1.05rem; font-weight: 500; }

                .cv-content { display: grid; grid-template-columns: 1.2fr 1fr; gap: 3rem; }
                
                .cv-chart-card { background: #fff; padding: 2.5rem; border-radius: 32px; box-shadow: 0 10px 40px rgba(0,0,0,0.03); border: 1px solid #fff; }
                .cv-chart-header { display: flex; justify-content: space-between; align-items: center; border-bottom: 2px solid #f1f5f9; padding-bottom: 1.5rem; }
                .cv-chart-header h2 { font-size: 1.3rem; font-weight: 800; margin: 0; }
                
                .cv-legend { display: flex; gap: 1.2rem; }
                .cv-legend-item { font-size: 0.85rem; font-weight: 700; color: #64748b; display: flex; align-items: center; gap: 0.5rem; }
                .cv-dot { width: 10px; height: 10px; border-radius: 50%; display: inline-block; }
                .cv-dot.baseline { background: #94a3b8; }
                .cv-dot.current { background: #4f46e5; }

                .cv-section-title { font-size: 1.4rem; font-weight: 800; margin-bottom: 2rem; }
                
                .cv-metrics-list { display: flex; flex-direction: column; gap: 1rem; margin-bottom: 2.5rem; }
                .cv-metric-row { background: #fff; padding: 1.5rem; border-radius: 20px; display: flex; justify-content: space-between; align-items: center; box-shadow: 0 4px 6px rgba(0,0,0,0.02); border: 1px solid #f1f5f9; }
                .cv-metric-info { display: flex; flex-direction: column; gap: 0.2rem; }
                .cv-metric-cat { font-weight: 700; color: #1e293b; font-size: 1rem; }
                .cv-metric-status { font-size: 0.8rem; color: #94a3b8; font-weight: 600; text-transform: uppercase; letter-spacing: 0.03em; }
                .cv-metric-change { font-size: 1.5rem; font-weight: 800; }

                .cv-analysis-box { background: linear-gradient(135deg, #eff6ff 0%, #e0f2fe 100%); padding: 2rem; border-radius: 28px; border: 1px solid #dbeafe; color: #1e40af; }
                .cv-analysis-box h3 { font-size: 1.1rem; font-weight: 800; margin-bottom: 1rem; }
                .cv-analysis-box p { font-size: 1rem; line-height: 1.7; margin-bottom: 1.5rem; font-weight: 500; }
                
                .cv-recommendation { background: #fff; padding: 1.2rem; border-radius: 16px; font-size: 0.95rem; border-left: 6px solid #3b82f6; box-shadow: 0 4px 12px rgba(59,130,246,0.08); }

                @media (max-width: 1100px) { .cv-content { grid-template-columns: 1fr; } }
            `}} />
        </div>
    );
};

export default ComparisonView;
