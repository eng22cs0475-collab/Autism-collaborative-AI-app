import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

const AppDescription = () => {
    const navigate = useNavigate();
    const [currentSlide, setCurrentSlide] = useState(0);

    const slides = [
        { url: "/slideshow/slide1.png", title: "Patient Dashboard", subtitle: "Engaging therapeutic activities" },
        { url: "/slideshow/slide2.png", title: "Parent Dashboard", subtitle: "Comprehensive family oversight" },
        { url: "/slideshow/slide3.png", title: "Therapist Portal", subtitle: "Professional case management" },
        { url: "/slideshow/slide4.png", title: "Clinical Insights", subtitle: "Deep patient data analytics" },
        { url: "/slideshow/slide5.png", title: "Admin Ecosystem", subtitle: "Secure platform management" },
        { url: "/slideshow/slide6.png", title: "AI Speech Therapy", subtitle: "Adaptive level-based learning" },
        { url: "/slideshow/slide7.png", title: "Smart Feedback", subtitle: "Real-time AI voice analysis" },
        { url: "/slideshow/slide8.png", title: "Progress Metrics", subtitle: "Precision performance tracking" },
        { url: "/slideshow/slide9.png", title: "Therapy Analysis", subtitle: "In-depth behavioral feedback" }
    ];

    useEffect(() => {
        const timer = setInterval(() => {
            setCurrentSlide((prev) => (prev + 1) % slides.length);
        }, 4000);
        return () => clearInterval(timer);
    }, []);

    return (
        <div className="min-h-screen bg-slate-950 font-['Inter'] relative overflow-y-auto">
            {/* Dynamic Background Elements */}
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/20 rounded-full blur-[120px] animate-pulse"></div>
            <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-indigo-600/20 rounded-full blur-[120px] animate-pulse delay-700"></div>
            
            <div className="relative z-10 max-w-6xl mx-auto px-6 py-12 lg:py-20">
                {/* Back Navigation */}
                <button 
                    onClick={() => navigate('/parent/')}
                    className="group mb-12 inline-flex items-center text-slate-400 hover:text-white transition-all duration-300 cursor-pointer bg-transparent border-none"
                >
                    <div className="mr-3 w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center group-hover:bg-blue-600 transition-colors shadow-lg shadow-black/20">
                        <span className="text-xl text-white">←</span>
                    </div>
                    <span className="font-semibold tracking-wide">Return to Dashboard</span>
                </button>

                {/* Hero Section */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center mb-12">
                    <div className="animate-in fade-in slide-in-from-left duration-1000">
                        <div className="inline-block px-4 py-1.5 mb-6 rounded-full bg-blue-500/10 border border-blue-500/20 backdrop-blur-md">
                            <span className="text-blue-400 text-xs font-bold uppercase tracking-widest text-shadow-sm">Vision 2026</span>
                        </div>
                        <h1 className="text-5xl lg:text-7xl font-['Outfit'] font-extrabold text-white leading-[1.1] mb-8">
                            Empowering <span className="bg-clip-text text-transparent bg-linear-to-r from-blue-400 to-indigo-400 font-black">Brighter</span> Futures.
                        </h1>
                        <p className="text-xl text-slate-400 leading-relaxed max-w-xl">
                            The Autism Care Platform is a precision-engineered ecosystem designed to bridge clinical excellence with daily home-based intervention.
                        </p>
                    </div>
                    
                    <div className="bg-white/5 backdrop-blur-2xl rounded-[2.5rem] p-4 lg:p-6 border border-white/10 shadow-2xl animate-in fade-in zoom-in duration-1000 relative group overflow-hidden">
                        <div className="aspect-video bg-slate-900 rounded-2xl flex items-center justify-center overflow-hidden relative shadow-inner">
                            {/* Slideshow Container */}
                            <div className="absolute inset-0 transition-opacity duration-1000 flex items-center justify-center">
                                <img 
                                    src={slides[currentSlide].url} 
                                    alt={slides[currentSlide].title}
                                    className="w-full h-full object-cover object-top opacity-90 group-hover:scale-105 transition-transform duration-700"
                                />
                                <div className="absolute inset-0 bg-linear-to-t from-slate-950/80 via-transparent to-transparent"></div>
                            </div>
                            
                            {/* Captions */}
                            <div className="absolute bottom-6 left-6 right-6 z-20">
                                <h4 className="text-white font-bold text-lg font-['Outfit'] mb-1 drop-shadow-lg">{slides[currentSlide].title}</h4>
                                <p className="text-blue-300 text-sm font-medium drop-shadow-md">{slides[currentSlide].subtitle}</p>
                            </div>

                            {/* Indicators */}
                            <div className="absolute top-6 right-6 flex gap-1.5 z-20">
                                {slides.map((_, i) => (
                                    <div 
                                        key={i} 
                                        className={`h-1 rounded-full transition-all duration-500 ${i === currentSlide ? 'w-6 bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.6)]' : 'w-2 bg-white/20'}`}
                                    />
                                ))}
                            </div>

                            {/* Navigation Overlays */}
                            <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 flex justify-between px-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                <button 
                                    onClick={(e) => { e.stopPropagation(); setCurrentSlide((prev) => (prev - 1 + slides.length) % slides.length); }}
                                    className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white hover:bg-blue-600 transition-colors"
                                >←</button>
                                <button 
                                    onClick={(e) => { e.stopPropagation(); setCurrentSlide((prev) => (prev + 1) % slides.length); }}
                                    className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-md flex items-center justify-center text-white hover:bg-blue-600 transition-colors"
                                >→</button>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Spacing: 1 line space equivalent */}
                <div className="h-8 lg:h-12"></div>

                {/* Core Pillars - Restored 4 Cards exactly like the picture */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-24">
                    {[
                        { icon: "🧩", title: "Monitoring", desc: "Precision tracking of behavioral milestones and sensory patterns." },
                        { icon: "🤝", title: "Collaboration", desc: "Real-time synergy between families and medical professionals." },
                        { icon: "🤖", title: "AI Insights", desc: "Neural-driven insights for emotion and speech analysis." },
                        { icon: "📚", title: "Learning", desc: "Evidence-based curriculum tailored to individual neuro-profiles." }
                    ].map((pill, idx) => (
                        <div key={idx} className="group p-8 rounded-3xl bg-slate-900/50 border border-slate-800 hover:border-blue-500/50 hover:bg-slate-800/80 transition-all duration-500 transform hover:-translate-y-2 text-center">
                            <div className="text-4xl mb-6 transform group-hover:scale-110 transition-transform duration-300 inline-block">{pill.icon}</div>
                            <h3 className="text-xl font-bold text-white mb-3 font-['Outfit']">{pill.title}</h3>
                            <p className="text-slate-400 text-sm leading-relaxed">{pill.desc}</p>
                        </div>
                    ))}
                </div>

                {/* Spacing: 1 line space equivalent */}
                <div className="h-8 lg:h-12"></div>

                {/* Detailed Narrative Section - Restored Drop Cap and Layout */}
                <div className="relative p-1 bg-linear-to-r from-blue-600/50 via-indigo-500/50 to-purple-600/50 rounded-[3rem] mb-24">
                    <div className="bg-slate-900 rounded-[2.9rem] px-10 py-16 lg:px-20 overflow-hidden relative">
                        <div className="absolute top-0 right-0 w-64 h-64 bg-blue-600/10 rounded-full blur-[80px]"></div>
                        
                        <div className="relative z-10">
                            <h2 className="text-3xl lg:text-4xl font-['Outfit'] font-bold text-white mb-10 text-center">Modern Care Framework</h2>
                            
                            <div className="prose prose-invert max-w-none grid grid-cols-1 lg:grid-cols-2 gap-12 text-slate-300">
                                <div>
                                    <p className="text-lg mb-6">
                                        <span className="text-6xl font-bold text-blue-500 float-left mr-3 mt-1 leading-[0.8]">O</span>
                                        ur platform operates on a multi-tier security and analysis architecture. We believe that autism support should be as unique as the children it serves. By integrating computer vision for emotion detection and NLP for speech clarity monitoring, we provide a data-rich environment for intervention.
                                    </p>
                                    <p>
                                        The collaborative nature of our dashboard ensures that doctors are never out of the loop. Every upload, result, and milestone is instantly accessible, allowing for rapid adjustment of therapy plans.
                                    </p>
                                </div>
                                <div className="space-y-8">
                                    {[
                                        { title: "Emotion Therapy", emoji: "🎭", desc: "Dynamic sessions using adaptive recognition algorithms to support emotional IQ." },
                                        { title: "Interactive Learning", emoji: "🎮", desc: "Gamified modules that reward progress and encourage social imitation." },
                                        { title: "Automated Reporting", emoji: "📊", desc: "High-fidelity clinical reports generated from longitudinal behavioral data." }
                                    ].map((item, idx) => (
                                        <div key={idx} className="flex items-start bg-white/5 p-4 rounded-2xl border border-white/5 hover:border-blue-500/30 transition-colors">
                                            <div className="text-2xl mr-4 flex-shrink-0">{item.emoji}</div>
                                            <div><strong className="text-white block mb-1 font-['Outfit']">{item.title}</strong> {item.desc}</div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Closing Message */}
                <div className="text-center pb-40">
                    <div className="inline-block p-1 rounded-2xl bg-slate-800 mb-8">
                        <div className="px-6 py-4 bg-slate-900 rounded-xl border border-slate-700">
                            <p className="text-blue-400 font-medium italic">"Changing lives, one data point at a time."</p>
                        </div>
                    </div>
                    <p className="text-slate-500 text-xs font-bold uppercase tracking-[0.2em] mb-4">© 2026 Collaborative Autism Platform</p>
                    <p className="text-slate-600 text-[10px] uppercase tracking-widest">Secure • AI-Powered • Human-Centered</p>
                </div>
            </div>
            
            <style dangerouslySetInnerHTML={{ __html: `
                @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
                @keyframes slide-in-from-left { from { transform: translateX(-20px); } to { transform: translateX(0); } }
                @keyframes zoom-in { from { transform: scale(0.95); opacity: 0; } to { transform: scale(1); opacity: 1; } }
                .animate-in { animation-fill-mode: both; }
                .fade-in { animation-name: fade-in; }
                .slide-in-from-left { animation-name: slide-in-from-left; }
                .zoom-in { animation-name: zoom-in; }
                .duration-1000 { animation-duration: 1000ms; }
                .text-shadow-sm { text-shadow: 0 1px 2px rgba(0,0,0,0.1); }
            `}} />
        </div>
    );
};

export default AppDescription;
