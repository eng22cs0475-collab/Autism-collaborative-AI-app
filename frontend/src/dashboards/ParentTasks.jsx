import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const ParentTasks = () => {
    const navigate = useNavigate();

    useEffect(() => {
        const main = document.querySelector('.parent-main-content');
        if (main) {
            main.style.background = '#0a1128';
            main.style.padding = '0';
        }
        return () => {
            if (main) {
                main.style.background = '';
                main.style.padding = '';
            }
        };
    }, []);

    const dailyTasks = [
        // Real Life Tasks First
        { id: 1, category: 'Real Life', task: 'Morning Sensory Routine (Soft brushing or weighted vest)', emoji: '☀️' },
        { id: 2, category: 'Real Life', task: 'Review Visual Schedule for the day with the child', emoji: '📅' },
        { id: 3, category: 'Real Life', task: '30 Minutes of Outdoor Physical Activity (Swings or walking)', emoji: '⚽' },
        { id: 7, category: 'Real Life', task: 'Social Interaction Play (Turn-taking games for 15 mins)', emoji: '🤝' },
        { id: 8, category: 'Real Life', task: 'Calm Down Routine / Bedtime Story (Deep pressure touch)', emoji: '🌙' },
        
        // App Based Tasks Second (with durations)
        { id: 4, category: 'App Based', task: 'Practice Emotion Recognition (15-20 minutes session)', emoji: '🤳' },
        { id: 5, category: 'App Based', task: 'Complete one set of Speech Therapy exercises (15-20 minutes)', emoji: '🗣️' },
        { id: 6, category: 'App Based', task: 'Log the child\'s daily progress and mood (15-20 minutes)', emoji: '📝' },
        { id: 9, category: 'App Based', task: 'Check Doctor\'s feedback and adjust routines (15-20 minutes)', emoji: '👨‍⚕️' }
    ];

    return (
        <div style={{ margin: '-1.5rem', minHeight: '100%', background: '#0a1128', padding: '2rem 3rem 4rem 3rem' }} className="animate-in fade-in duration-700">
            <div className="w-full">
                {/* Header */}
                <div className="flex items-center justify-between mb-12">
                    <button 
                        onClick={() => navigate('/parent')}
                        className="flex items-center gap-2 text-blue-400 hover:text-blue-300 transition-colors group"
                    >
                        <span className="text-2xl group-hover:-translate-x-1 transition-transform">←</span>
                        <span className="font-semibold uppercase tracking-wider text-sm">Dashboard</span>
                    </button>
                    <div className="text-right">
                        <h1 className="text-4xl font-['Outfit'] font-black text-white mb-2 italic lowercase overflow-hidden">
                            Daily <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-indigo-400 font-normal not-italic">Roadmap</span>
                        </h1>
                        <p className="text-slate-400 text-sm">Consistency is the key to progress</p>
                    </div>
                </div>

                {/* Tasks Grid */}
                <div className="grid gap-4">
                    {dailyTasks.map((item, index) => (
                        <div 
                            key={item.id}
                            className="bg-slate-900/40 backdrop-blur-xl border border-slate-800/50 p-6 rounded-2xl flex items-center justify-between hover:border-blue-500/30 transition-all group animate-in slide-in-from-bottom duration-500"
                            style={{ animationDelay: `${index * 100}ms` }}
                        >
                            <div className="flex items-center gap-6">
                                <div className="w-14 h-14 rounded-xl bg-slate-800/50 flex items-center justify-center text-3xl group-hover:scale-110 transition-transform shadow-inner">
                                    {item.emoji}
                                </div>
                                <div>
                                    <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full mb-2 inline-block ${
                                        item.category === 'Real Life' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-blue-500/10 text-blue-400'
                                    }`}>
                                        {item.category}
                                    </span>
                                    <h3 className="text-lg font-['Inter'] text-slate-100 font-medium">{item.task}</h3>
                                </div>
                            </div>
                            <div className="w-8 h-8 rounded-full border-2 border-slate-700 flex items-center justify-center group-hover:border-blue-500 group-hover:bg-blue-500/10 transition-all">
                                <span className="text-transparent group-hover:text-blue-400 text-sm">✓</span>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Motivational Quote */}
                <div className="mt-12 text-center p-8 bg-gradient-to-r from-blue-600/10 via-indigo-600/10 to-blue-600/10 rounded-3xl border border-blue-500/20">
                    <p className="text-blue-200/70 italic font-['Inter']">
                        "The most important thing a parent can give a child is their time and understanding."
                    </p>
                </div>
            </div>
        </div>
    );
};

export default ParentTasks;
