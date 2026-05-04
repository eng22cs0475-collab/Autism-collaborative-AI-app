import React from 'react';
import { useNavigate } from 'react-router-dom';

const ManualGuidelines = () => {
    const navigate = useNavigate();

    const sections = [
        {
            title: "Parental Supervision",
            icon: "👨‍👩‍👧‍👦",
            items: [
                "Children should never use the app singlehandedly; always participate together.",
                "Use the platform as a conversation starter between you and your child.",
                "Monitor emotional responses during AI therapy sessions in real-time."
            ]
        },
        {
            title: "Digital Wellness",
            icon: "⏳",
            items: [
                "Limit total screen time to a maximum of 2 hours per day.",
                "Integrate 15-minute breaks after every 30 minutes of app usage.",
                "Avoid using the app at least 1 hour before scheduled sleep time."
            ]
        },
        {
            title: "Physical & Social Balance",
            icon: "🏃‍♂️",
            items: [
                "Balance digital learning with active physical play and outdoor activities.",
                "The app is a supplement—encourage offline social interactions daily.",
                "Prioritize sensory exploration in the real world over virtual tasks."
            ]
        },
        {
            title: "Effective Engagement",
            icon: "🧠",
            items: [
                "Choose a calm, distraction-free environment for therapy sessions.",
                "Encourage effort rather than just correct results to build confidence.",
                "Discuss progress reports with your therapist for a holistic care approach."
            ]
        }
    ];

    return (
        <div className="min-h-screen bg-slate-950 font-['Inter'] relative overflow-y-auto">
            {/* Dynamic Background */}
            <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-600/10 rounded-full blur-[120px] animate-pulse"></div>
            <div className="absolute bottom-[-10%] left-[-10%] w-[50%] h-[50%] bg-indigo-600/10 rounded-full blur-[120px] animate-pulse delay-1000"></div>
            
            <div className="relative z-10 max-w-6xl mx-auto px-6 py-12 lg:py-20">
                {/* Back Navigation */}
                <button 
                    onClick={() => navigate('/parent/')}
                    className="group mb-12 inline-flex items-center text-slate-400 hover:text-white transition-all duration-300 cursor-pointer bg-transparent border-none"
                >
                    <div className="mr-3 w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center group-hover:bg-blue-600 transition-colors shadow-lg shadow-black/20">
                        <span className="text-xl text-white">←</span>
                    </div>
                    <span className="font-semibold tracking-wide">Back to Dashboard</span>
                </button>

                {/* Header */}
                <div className="text-center mb-16 animate-in fade-in slide-in-from-bottom duration-1000">
                    <h1 className="text-4xl lg:text-6xl font-['Outfit'] font-extrabold text-white mb-6">
                        Usage <span className="text-blue-500">Guidelines</span>
                    </h1>
                    <p className="text-slate-400 text-lg max-w-2xl mx-auto">
                        A collaborative manual for parents and children to ensure a safe, balanced, and high-impact therapeutic experience.
                    </p>
                </div>

                {/* Spacing: 1 line space equivalent */}
                <div className="h-12 lg:h-16"></div>

                {/* Guidelines Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-20 px-2">
                    {sections.map((section, idx) => (
                        <div 
                            key={idx} 
                            className="bg-white/5 backdrop-blur-xl rounded-[2.5rem] p-8 lg:p-10 border border-white/10 hover:border-blue-500/40 transition-all duration-500 group animate-in fade-in slide-in-from-bottom"
                            style={{ animationDelay: `${idx * 150}ms` }}
                        >
                            <div className="flex items-center mb-8">
                                <div className="w-14 h-14 rounded-2xl bg-blue-600/20 flex items-center justify-center text-3xl group-hover:scale-110 transition-transform duration-300 mr-5">
                                    {section.icon}
                                </div>
                                <h3 className="text-2xl font-bold text-white font-['Outfit']">{section.title}</h3>
                            </div>
                            <ul className="space-y-6">
                                {section.items.map((item, i) => (
                                    <li key={i} className="flex items-start text-slate-300 leading-relaxed">
                                        <span className="text-blue-500 mr-3 mt-1.5 flex-shrink-0">•</span>
                                        <span>{item}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>

                {/* Spacing: 1 line space equivalent */}
                <div className="h-12 lg:h-16"></div>

                {/* Essential Reminder Box */}
                <div className="bg-linear-to-r from-blue-600/20 to-indigo-600/20 backdrop-blur-3xl rounded-[3rem] p-10 lg:p-16 border border-white/10 text-center relative overflow-hidden mb-24">
                    <div className="absolute top-0 left-0 w-full h-1 bg-linear-to-r from-transparent via-blue-500 to-transparent"></div>
                    <div className="relative z-10 max-w-3xl mx-auto">
                        <div className="text-5xl mb-6">🎯</div>
                        <h2 className="text-3xl font-bold text-white font-['Outfit'] mb-6">The Golden Rule</h2>
                        <p className="text-xl text-slate-300 italic leading-relaxed">
                            "The app is a bridge to the real world, not a replacement for it. Encourage your child to take their virtual successes and turn them into physical milestones."
                        </p>
                    </div>
                </div>

                {/* Footer Credits */}
                <div className="text-center pb-24 opacity-60">
                    <p className="text-slate-500 text-xs font-bold uppercase tracking-[0.2em]">Manual v1.0 • Safety First • Growth Mindset</p>
                </div>
            </div>

            <style dangerouslySetInnerHTML={{ __html: `
                @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
                @keyframes slide-in-from-bottom { from { transform: translateY(20px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
                .animate-in { animation-fill-mode: both; }
                .fade-in { animation-name: fade-in; }
                .slide-in-from-bottom { animation-name: slide-in-from-bottom; }
                .duration-1000 { animation-duration: 1000ms; }
            `}} />
        </div>
    );
};

export default ManualGuidelines;
