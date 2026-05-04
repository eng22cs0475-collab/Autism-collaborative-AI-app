import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const ParentProfile = () => {
    const navigate = useNavigate();
    const [profile, setProfile] = useState(null);
    const [isEditing, setIsEditing] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [formData, setFormData] = useState({
        full_name: '',
        age: '',
        child_name: '',
        supervising_doctor: '',
        hospital: '',
        profession: '',
        date_of_birth: '',
        profile_picture: null
    });

    const token = localStorage.getItem('token');

    useEffect(() => {
        fetchProfile();
    }, []);

    // Auto-calculate age when date_of_birth changes
    useEffect(() => {
        if (formData.date_of_birth) {
            const birthDate = new Date(formData.date_of_birth);
            const today = new Date();
            let age = today.getFullYear() - birthDate.getFullYear();
            const monthDiff = today.getMonth() - birthDate.getMonth();
            
            if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
                age--;
            }
            
            if (age >= 0 && age !== parseInt(formData.age)) {
                setFormData(prev => ({ ...prev, age: age.toString() }));
            }
        }
    }, [formData.date_of_birth]);

    const fetchProfile = async () => {
        try {
            const res = await axios.get('http://localhost:8000/api/parents/profile/', {
                headers: { Authorization: `Token ${token}` }
            });
            setProfile(res.data);
            setFormData({
                full_name: res.data.full_name || '',
                age: res.data.age || '',
                child_name: res.data.child_name || '',
                supervising_doctor: res.data.supervising_doctor || '',
                hospital: res.data.hospital || '',
                profession: res.data.profession || '',
                date_of_birth: res.data.date_of_birth || '',
                profile_picture: null
            });
            setLoading(false);
        } catch (err) {
            setError("Failed to load profile");
            setLoading(false);
        }
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleFileChange = (e) => {
        setFormData(prev => ({ ...prev, profile_picture: e.target.files[0] }));
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        const data = new FormData();
        Object.keys(formData).forEach(key => {
            if (formData[key] !== null) {
                data.append(key, formData[key]);
            }
        });

        try {
            await axios.put('http://localhost:8000/api/parents/profile/', data, {
                headers: { 
                    Authorization: `Token ${token}`,
                    'Content-Type': 'multipart/form-data'
                }
            });
            setIsEditing(false);
            fetchProfile();
        } catch (err) {
            setError("Failed to update profile");
            setLoading(false);
        }
    };

    if (loading) return (
        <div className="min-h-screen bg-slate-950 flex items-center justify-center">
            <div className="w-12 h-12 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
    );

    return (
        <div className="min-h-screen bg-slate-950 font-['Inter'] relative overflow-y-auto pb-20">
            {/* Dynamic Background */}
            <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-600/10 rounded-full blur-[120px]"></div>
            
            <div className="relative z-10 max-w-6xl mx-auto px-6 py-12">
                {/* Header Navigation */}
                <div className="flex justify-between items-center mb-12">
                    <button 
                        onClick={() => navigate('/parent/')}
                        className="group inline-flex items-center text-slate-400 hover:text-white transition-all bg-transparent border-none cursor-pointer"
                    >
                        <div className="mr-3 w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center group-hover:bg-blue-600 transition-colors">
                            <span className="text-white">←</span>
                        </div>
                        <span className="font-semibold">Dashboard</span>
                    </button>
                    
                    <button 
                        onClick={() => setIsEditing(!isEditing)}
                        className={`px-6 py-2 rounded-full font-bold transition-all ${isEditing ? 'bg-slate-800 text-white' : 'bg-blue-600 text-white hover:bg-blue-500 shadow-lg shadow-blue-600/20'}`}
                    >
                        {isEditing ? 'Cancel Edit' : 'Edit Profile'}
                    </button>
                </div>

                {/* Profile Card */}
                <div className="bg-white/5 backdrop-blur-2xl rounded-[2.5rem] border border-white/10 overflow-hidden shadow-2xl">
                    {/* Cover Area */}
                    <div className="h-32 bg-linear-to-r from-blue-600/30 to-indigo-600/30 relative">
                        <div className="absolute -bottom-16 left-10 p-1 bg-slate-950 rounded-full border-4 border-slate-900 shadow-xl overflow-hidden">
                            <div className="w-32 h-32 rounded-full bg-slate-800 flex items-center justify-center text-5xl relative overflow-hidden">
                                {profile?.profile_picture ? (
                                    <img src={profile.profile_picture} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-700" alt="" />
                                ) : (
                                    <span className="opacity-40 group-hover:scale-110 transition-transform select-none">👤</span>
                                )}
                            </div>
                        </div>
                    </div>

                    <div className="pt-20 px-10 pb-10">
                        {isEditing ? (
                            <form onSubmit={handleSubmit} className="space-y-6">
                                <h2 className="text-3xl font-['Outfit'] font-bold text-white mb-8">Update Profile</h2>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <label className="text-slate-400 text-sm font-semibold ml-1">Full Name</label>
                                        <input type="text" name="full_name" value={formData.full_name} onChange={handleInputChange} className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-4 py-3 text-white focus:border-blue-500 transition-all outline-none" required />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-slate-400 text-sm font-semibold ml-1">Age (Auto-calculated)</label>
                                        <input type="number" name="age" value={formData.age} readOnly className="w-full bg-slate-900/30 border border-slate-800 rounded-xl px-4 py-3 text-slate-500 cursor-not-allowed outline-none" />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-slate-400 text-sm font-semibold ml-1">Child Name</label>
                                        <input type="text" name="child_name" value={formData.child_name} onChange={handleInputChange} className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-4 py-3 text-white focus:border-blue-500 transition-all outline-none" />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-slate-400 text-sm font-semibold ml-1">Date of Birth</label>
                                        <input type="date" name="date_of_birth" value={formData.date_of_birth} onChange={handleInputChange} className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-4 py-3 text-white focus:border-blue-500 transition-all outline-none" />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-slate-400 text-sm font-semibold ml-1">Supervision Doctor</label>
                                        <input type="text" name="supervising_doctor" value={formData.supervising_doctor} onChange={handleInputChange} className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-4 py-3 text-white focus:border-blue-500 transition-all outline-none" />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-slate-400 text-sm font-semibold ml-1">Hospital Name</label>
                                        <input type="text" name="hospital" value={formData.hospital} onChange={handleInputChange} className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-4 py-3 text-white focus:border-blue-500 transition-all outline-none" />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-slate-400 text-sm font-semibold ml-1">Profession</label>
                                        <input type="text" name="profession" value={formData.profession} onChange={handleInputChange} className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-4 py-3 text-white focus:border-blue-500 transition-all outline-none" />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-slate-400 text-sm font-semibold ml-1">Profile Picture</label>
                                        <input type="file" onChange={handleFileChange} className="w-full bg-slate-900/50 border border-slate-800 rounded-xl px-4 py-2 text-slate-400 focus:border-blue-500 transition-all outline-none" />
                                    </div>
                                </div>
                                <div className="pt-6">
                                    <button type="submit" className="w-full py-4 bg-linear-to-r from-blue-600 to-indigo-600 text-white rounded-xl font-bold shadow-xl shadow-blue-600/20 hover:scale-[1.02] active:scale-[0.98] transition-all">
                                        Save Profile Changes
                                    </button>
                                </div>
                            </form>
                        ) : (
                            <div className="space-y-10 animate-in fade-in duration-700">
                                <div>
                                    <h2 className="text-5xl font-['Outfit'] font-bold text-white mb-3">{profile?.full_name}</h2>
                                    <p className="text-blue-400 font-bold tracking-[0.2em] uppercase text-xs">{profile?.profession || 'Parent Member'}</p>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                                    {[
                                        { label: "Child Info", value: profile?.child_name || 'Not set', emoji: "👶" },
                                        { label: "Age", value: profile?.age ? `${profile.age} years` : 'Not set', emoji: "🎂" },
                                        { label: "Date of Birth", value: profile?.date_of_birth || 'Not set', emoji: "🗓️" },
                                        { label: "Hospital", value: profile?.hospital || 'Not set', emoji: "🏥" },
                                        { label: "Supervisor", value: profile?.supervising_doctor || 'Not set', emoji: "👨‍⚕️" },
                                        { label: "Member ID", value: profile?.parent_id || 'Pending', emoji: "🆔" },
                                        { label: "Location", value: profile?.city || 'Not set', emoji: "📍" },
                                        { label: "Status", value: profile?.is_approved ? "Verified" : "Pending", emoji: "✅" }
                                    ].map((item, i) => (
                                        <div key={i} className="p-8 rounded-[2rem] bg-white/5 border border-white/5 hover:bg-white/10 hover:border-blue-500/30 transition-all duration-300 group">
                                            <div className="text-3xl mb-4 group-hover:scale-110 transition-transform">{item.emoji}</div>
                                            <p className="text-slate-500 text-[10px] font-black uppercase tracking-widest mb-2">{item.label}</p>
                                            <p className="text-white font-semibold text-lg">{item.value}</p>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            <style dangerouslySetInnerHTML={{ __html: `
                @keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
                .animate-in { animation-fill-mode: both; }
                .fade-in { animation-name: fade-in; }
                .duration-700 { animation-duration: 700ms; }
            `}} />
        </div>
    );
};

export default ParentProfile;
