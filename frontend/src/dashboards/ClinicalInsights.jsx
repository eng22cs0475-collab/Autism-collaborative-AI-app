import React from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { 
    LineChart, Line, AreaChart, Area, BarChart, Bar, 
    XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
    Legend, Cell, PieChart, Pie 
} from 'recharts';

const ClinicalInsights = () => {
    const { patientId } = useParams();
    const navigate = useNavigate();

    // High-fidelity Dummy Data: Engagement Metrics (Logins per Week)
    const engagementData = [
        { name: 'Week 1', logins: 4, duration: 45 },
        { name: 'Week 2', logins: 6, duration: 120 },
        { name: 'Week 3', logins: 3, duration: 60 },
        { name: 'Week 4', logins: 7, duration: 180 },
        { name: 'Week 5', logins: 5, duration: 130 },
    ];

    // Module Performance Data
    const performanceData = [
        { module: 'Speech', score: 85, target: 90 },
        { module: 'Emotion', score: 72, target: 80 },
        { module: 'Social', score: 45, target: 70 },
        { module: 'Games', score: 95, target: 100 },
    ];

    // Pie Chart Data: Time Distribution
    const timeDistribution = [
        { name: 'Speech Therapy', value: 40, color: '#6366f1' },
        { name: 'Emotion Mirror', value: 25, color: '#a855f7' },
        { name: 'Social Stories', value: 20, color: '#ec4899' },
        { name: 'Free Play', value: 15, color: '#3b82f6' },
    ];

    return (
        <div className="ci-container">
            <header className="ci-header">
                <button onClick={() => navigate(-1)} className="ci-back-btn">← Back</button>
                <div className="ci-title-area">
                    <h1>Comprehensive Clinical Insights</h1>
                    <p>Advanced Analytics & Engagement metrics for Patient ID: {patientId}</p>
                </div>
            </header>

            <div className="ci-grid">
                {/* 1. Engagement Summary Card */}
                <div className="ci-card full-width">
                    <div className="ci-card-header">
                        <h2>📊 Platform Engagement & Consistency</h2>
                        <span className="ci-status-badge">Consistent User</span>
                    </div>
                    <div style={{ height: '300px', width: '100%', marginTop: '1.5rem' }}>
                        <ResponsiveContainer>
                            <AreaChart data={engagementData}>
                                <defs>
                                    <linearGradient id="colorLogins" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#6366f1" stopOpacity={0.1}/>
                                        <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                                <Tooltip 
                                    contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 8px 16px rgba(0,0,0,0.1)'}} 
                                    formatter={(value, name) => [value, name === 'logins' ? 'Logins' : 'Duration (min)']}
                                />
                                <Area type="monotone" dataKey="logins" stroke="#6366f1" strokeWidth={3} fillOpacity={1} fill="url(#colorLogins)" name="Weekly Logins" />
                                <Area type="monotone" dataKey="duration" stroke="#a855f7" strokeWidth={2} fillOpacity={0.05} fill="#a855f7" name="Total Duration (min)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* 2. Performance Comparison */}
                <div className="ci-card">
                    <div className="ci-card-header">
                        <h2>🏆 Module Proficiency vs. Targets</h2>
                    </div>
                    <div style={{ height: '300px', width: '100%', marginTop: '1.5rem' }}>
                        <ResponsiveContainer>
                            <BarChart data={performanceData} layout="vertical">
                                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                                <XAxis type="number" hide />
                                <YAxis dataKey="module" type="category" axisLine={false} tickLine={false} tick={{fill: '#1e293b', fontWeight: 600}} />
                                <Tooltip cursor={{fill: 'rgba(241, 245, 249, 0.5)'}} />
                                <Bar dataKey="score" fill="#6366f1" radius={[0, 4, 4, 0]} barSize={20} name="Current Score" />
                                <Bar dataKey="target" fill="#e2e8f0" radius={[0, 4, 4, 0]} barSize={10} name="Regional Target" />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* 3. Time Distribution */}
                <div className="ci-card">
                    <div className="ci-card-header">
                        <h2>🕒 Active Time Distribution</h2>
                    </div>
                    <div style={{ height: '300px', width: '100%', marginTop: '1.5rem' }}>
                        <ResponsiveContainer>
                            <PieChart>
                                <Pie
                                    data={timeDistribution}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={60}
                                    outerRadius={80}
                                    paddingAngle={5}
                                    dataKey="value"
                                    label={({ name, value }) => `${value} min`}
                                >
                                    {timeDistribution.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                    ))}
                                </Pie>
                                <Tooltip />
                                <Legend verticalAlign="bottom" height={36}/>
                            </PieChart>
                        </ResponsiveContainer>
                    </div>
                </div>

                {/* 4. Qualitative Insights AI Summary */}
                <div className="ci-card full-width ci-insight-card">
                    <div className="ci-insight-content">
                        <div className="ci-ai-icon">✨</div>
                        <div className="ci-ai-text">
                            <h3>AI Clinical Interpretation</h3>
                            <p>
                                Patient shows <strong>exceptional engagement consistency</strong>, maintaining a 5-day login streak this week. 
                                Therapy data indicates a <strong>strong correlation</strong> between session duration and speech module accuracy.
                                <br /><br />
                                <strong>Clinical Tip:</strong> The social interaction module currently has the highest drop-off rate (15 min avg). 
                                Consider adjusting session rewards to improve retention in this specific category.
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <style dangerouslySetInnerHTML={{ __html: `
                .ci-container { padding: 2rem; background: #f8fafc; min-height: 100vh; font-family: 'Inter', sans-serif; }
                .ci-header { display: flex; align-items: center; gap: 1.5rem; margin-bottom: 2rem; }
                .ci-back-btn { padding: 0.6rem 1.2rem; background: #fff; border: 1px solid #e2e8f0; border-radius: 10px; cursor: pointer; font-weight: 600; color: #64748b; transition: all 0.2s; }
                .ci-back-btn:hover { background: #f1f5f9; color: #1e293b; transform: translateX(-2px); }
                
                .ci-title-area h1 { font-size: 1.8rem; font-weight: 800; color: #0f172a; margin: 0; }
                .ci-title-area p { color: #64748b; margin-top: 0.2rem; font-size: 0.95rem; }

                .ci-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 1.5rem; }
                .ci-card { background: #fff; padding: 1.5rem; border-radius: 20px; box-shadow: 0 4px 6px -1px rgba(0,0,0,0.05); border: 1px solid #f1f5f9; }
                .ci-card.full-width { grid-column: span 2; }
                
                .ci-card-header { display: flex; justify-content: space-between; align-items: center; }
                .ci-card-header h2 { font-size: 1.1rem; font-weight: 700; color: #1e293b; margin: 0; }
                
                .ci-status-badge { background: #dcfce7; color: #166534; padding: 0.3rem 0.8rem; border-radius: 20px; font-size: 0.75rem; font-weight: 700; text-transform: uppercase; }

                .ci-insight-card { background: linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%); color: white; border: none; }
                .ci-insight-content { display: flex; gap: 1.5rem; align-items: flex-start; }
                .ci-ai-icon { font-size: 2.5rem; }
                .ci-ai-text h3 { margin: 0 0 0.5rem 0; font-size: 1.2rem; font-weight: 700; }
                .ci-ai-text p { margin: 0; font-size: 1rem; line-height: 1.6; opacity: 0.9; }

                @media (max-width: 900px) {
                    .ci-grid { grid-template-columns: 1fr; }
                    .ci-card.full-width { grid-column: span 1; }
                }
            `}} />
        </div>
    );
};

export default ClinicalInsights;
