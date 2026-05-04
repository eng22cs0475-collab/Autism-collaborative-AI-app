import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import API from '../api/axios';

const DoctorDashboard = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [patients, setPatients] = useState([]);
    const [loading, setLoading] = useState(true);
    const [appointments, setAppointments] = useState([]);
    const [slots, setSlots] = useState([]);
    const [newSlot, setNewSlot] = useState({ date: '', start_time: '', end_time: '' });
    const [isSavingSlot, setIsSavingSlot] = useState(false);
    const [fee, setFee] = useState(500);
    const [isUpdatingFee, setIsUpdatingFee] = useState(false);
    const [profilePhoto, setProfilePhoto] = useState(null);
    const fileInputRef = useRef(null);

    useEffect(() => {
        fetchDoctorPatients();
        fetchSchedulingData();
        fetchProfile();
    }, [user?.id]);

    const fetchProfile = async () => {
        try {
            const res = await API.get('/doctors/profile/');
            setFee(res.data.consultation_fee);
            setProfilePhoto(res.data.profile_photo);
        } catch (error) {
            console.error('Error fetching doctor profile:', error);
        }
    };

    const handlePhotoUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('profile_photo', file);

        try {
            const res = await API.patch('/doctors/profile/', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setProfilePhoto(res.data.profile_photo);
            alert('Profile photo updated!');
        } catch (error) {
            console.error('Upload failed:', error);
            alert('Failed to upload photo');
        }
    };

    const handleUpdateFee = async () => {
        setIsUpdatingFee(true);
        try {
            await API.patch('/doctors/profile/', { consultation_fee: fee });
            alert('Consultation fee updated successfully!');
        } catch (error) {
            alert('Failed to update fee');
        } finally {
            setIsUpdatingFee(false);
        }
    };

    const fetchSchedulingData = async () => {
        try {
            const [apptsRes, slotsRes] = await Promise.all([
                API.get('/patients/appointments/'),
                API.get('/patients/manage-slots/')
            ]);
            setAppointments(apptsRes.data);
            setSlots(slotsRes.data);
        } catch (error) {
            console.error('Error fetching scheduling data:', error);
        }
    };

    const handleAddSlot = async (e) => {
        e.preventDefault();
        setIsSavingSlot(true);
        try {
            await API.post('/patients/manage-slots/', newSlot);
            setNewSlot({ date: '', start_time: '', end_time: '' });
            fetchSchedulingData();
        } catch (error) {
            alert(error.response?.data?.error || 'Failed to add slot');
        } finally {
            setIsSavingSlot(false);
        }
    };

    const handleDeleteSlot = async (id) => {
        if (!window.confirm('Are you sure you want to delete this availability slot?')) return;
        try {
            await API.delete(`/patients/manage-slots/${id}/`);
            fetchSchedulingData();
        } catch (error) {
            alert(error.response?.data?.error || 'Failed to delete slot');
        }
    };

    const fetchDoctorPatients = async () => {
        try {
            setLoading(true);
            // Read token from the 'user' object stored in localStorage (where AuthContext saves it)
            const storedUser = JSON.parse(localStorage.getItem('user') || '{}');
            const doctorUserId = storedUser?.id || user?.id;
            console.log('Fetching patients for doctor user ID:', doctorUserId);
            console.log('Token:', storedUser?.token ? 'Present' : 'Missing');
            const response = await API.get(`/patients/doctor/${doctorUserId}/`);
            console.log('API Response:', response.data);
            console.log('Number of patients:', response.data.length);
            setPatients(response.data);
        } catch (error) {
            console.error('Error fetching patients:', error);
            console.error('Error response:', error.response?.data);
            console.error('Error status:', error.response?.status);
            setPatients([]);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="therapist-dashboard">
            <style dangerouslySetInnerHTML={{
                __html: `
                * { margin: 0; padding: 0; box-sizing: border-box; }

                .therapist-dashboard {
                    display: flex;
                    min-height: 100vh;
                    background: #f5f1ed;
                    font-family: 'Inter', -apple-system, sans-serif;
                    padding: 2rem;
                    gap: 2rem;
                }

                .dashboard-title {
                    font-size: 1.8rem;
                    font-weight: 800;
                    color: #1a3a4a;
                    margin-bottom: 2rem;
                    letter-spacing: 0.05em;
                }

                /* Profile Section */
                .profile-section {
                    background: white;
                    padding: 2.5rem;
                    border-radius: 15px;
                    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08);
                    text-align: center;
                    min-width: 200px;
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                }

                .profile-avatar {
                    width: 140px;
                    height: 140px;
                    background: linear-gradient(135deg, #6ba3d4 0%, #4a8cc9 100%);
                    border-radius: 50%;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    font-size: 4.5rem;
                    color: white;
                    margin-bottom: 2rem;
                    box-shadow: 0 8px 16px rgba(107, 163, 212, 0.3);
                    position: relative;
                    cursor: pointer;
                    overflow: hidden;
                    border: 4px solid white;
                }

                .profile-avatar img {
                    width: 100%;
                    height: 100%;
                    object-fit: cover;
                }

                .avatar-overlay {
                    position: absolute;
                    top: 0;
                    left: 0;
                    width: 100%;
                    height: 100%;
                    background: rgba(0,0,0,0.4);
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    opacity: 0;
                    transition: opacity 0.2s;
                    font-size: 2rem;
                    color: white;
                    pointer-events: none; /* Let the click through to the parent */
                }

                .profile-avatar:hover .avatar-overlay {
                    opacity: 1;
                }

                .profile-name {
                    font-size: 1.4rem;
                    font-weight: 700;
                    color: #1a3a4a;
                    margin-bottom: 0.5rem;
                }

                .profile-role {
                    font-size: 0.95rem;
                    color: #718096;
                    font-weight: 500;
                }

                /* Schedule Section */
                .schedule-section {
                    background: white;
                    padding: 2rem;
                    border-radius: 15px;
                    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08);
                    flex: 1;
                    min-width: 280px;
                }

                .section-title {
                    font-size: 1.1rem;
                    font-weight: 700;
                    color: #1a3a4a;
                    margin-bottom: 1.5rem;
                    padding-bottom: 1rem;
                    border-bottom: 2px solid #e2e8f0;
                }

                .schedule-item {
                    display: flex;
                    align-items: center;
                    padding: 1rem 0;
                    border-bottom: 1px solid #f0f0f0;
                }

                .schedule-item:last-child {
                    border-bottom: none;
                }

                .schedule-time {
                    font-weight: 600;
                    color: #2d3748;
                    min-width: 80px;
                }

                .schedule-patient {
                    color: #4a5568;
                    margin-left: 1.5rem;
                    flex: 1;
                }

                /* Patient List Section */
                .patient-list-section {
                    background: white;
                    padding: 2rem;
                    border-radius: 15px;
                    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08);
                    min-width: 220px;
                }

                .patient-list {
                    display: flex;
                    flex-direction: column;
                    gap: 0.8rem;
                }

                .patient-item {
                    padding: 1rem;
                    background: white;
                    border-left: 3px solid #e2e8f0;
                    transition: all 0.2s;
                    cursor: pointer;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 1rem;
                }

                .patient-item:hover {
                    background: #edf2f7;
                    border-left-color: #4299e1;
                    transform: translateX(4px);
                }

                .patient-name {
                    flex: 1;
                    color: #2d3748;
                    font-weight: 500;
                }

                .view-details-btn {
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                    color: white;
                    border: none;
                    padding: 0.5rem 1rem;
                    border-radius: 6px;
                    font-size: 0.85rem;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 0.2s;
                    white-space: nowrap;
                }

                .view-details-btn:hover {
                    transform: translateY(-2px);
                    box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4);
                }

                .empty-message {
                    padding: 1rem;
                    color: #718096;
                    text-align: center;
                    font-style: italic;
                }

                .logout-btn {
                    position: fixed;
                    bottom: 2rem;
                    right: 2rem;
                    background: #4a5568;
                    color: white;
                    border: none;
                    padding: 0.8rem 1.5rem;
                    border-radius: 8px;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 0.2s;
                }

                .logout-btn:hover {
                    background: #2d3748;
                }

                .main-content {
                    flex: 1;
                    display: flex;
                    flex-direction: column;
                }

                .sections-container {
                    display: flex;
                    gap: 2rem;
                    flex: 1;
                }

                @media (max-width: 1024px) {
                    .therapist-dashboard {
                        flex-direction: column;
                        padding: 1rem;
                    }

                    .sections-container {
                        flex-direction: column;
                    }

                    .profile-section {
                        min-width: auto;
                    }

                    .schedule-section,
                    .patient-list-section {
                        min-width: auto;
                    }
                }
                .slot-form {
                    display: flex;
                    flex-direction: column;
                    gap: 1rem;
                    margin-bottom: 2rem;
                }
                .slot-input-group {
                    display: flex;
                    flex-direction: column;
                    gap: 0.4rem;
                }
                .slot-input-group label {
                    font-size: 0.8rem;
                    font-weight: 700;
                    color: #4a5568;
                }
                .slot-input-group input {
                    padding: 0.6rem;
                    border: 1px solid #e2e8f0;
                    border-radius: 8px;
                    font-size: 0.9rem;
                }
                .add-slot-btn {
                    background: #3b82f6;
                    color: white;
                    border: none;
                    padding: 0.8rem;
                    border-radius: 8px;
                    font-weight: 700;
                    cursor: pointer;
                    transition: background 0.2s;
                }
                .add-slot-btn:hover { background: #2563eb; }
                .open-slots-list {
                    max-height: 200px;
                    overflow-y: auto;
                    display: flex;
                    flex-direction: column;
                    gap: 0.6rem;
                }
                .slot-tag {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    background: #f8fafc;
                    padding: 0.6rem 1rem;
                    border-radius: 10px;
                    border: 1px solid #e2e8f0;
                    font-size: 0.85rem;
                }
                .delete-slot-btn {
                    background: none;
                    border: none;
                    color: #f56565;
                    cursor: pointer;
                    font-weight: 800;
                    padding: 0 0.5rem;
                }
                .delete-slot-btn:hover { color: #c53030; }
                .availability-section {
                    background: white;
                    padding: 2rem;
                    border-radius: 15px;
                    box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08);
                    flex: 1;
                    min-width: 280px;
                }
            `}} />

            <div className="main-content">
                <h1 className="dashboard-title">THERAPIST DASHBOARD</h1>

                <div className="sections-container">
                    {/* Profile Section */}
                    <div className="profile-section">
                        <label 
                            className="profile-avatar" 
                            htmlFor="profile-photo-upload"
                            title="Click to change profile photo"
                        >
                            {profilePhoto ? (
                                <img src={profilePhoto} alt="Profile" />
                            ) : (
                                <span>👨‍⚕️</span>
                            )}
                            <div className="avatar-overlay">📷</div>
                        </label>
                        <input 
                            type="file" 
                            id="profile-photo-upload"
                            ref={fileInputRef} 
                            style={{ display: 'none' }} 
                            onChange={handlePhotoUpload}
                            accept="image/*"
                        />
                        <div className="profile-name">{user?.full_name || user?.username}</div>
                        <div className="profile-role">Therapist</div>
                        
                        <div style={{ marginTop: '2rem', width: '100%', borderTop: '1px solid #eee', paddingTop: '1rem' }}>
                            <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#4a5568', display: 'block', marginBottom: '0.5rem' }}>
                                Consultation Fee (₹)
                            </label>
                            <div style={{ display: 'flex', gap: '0.5rem' }}>
                                <input 
                                    type="number" 
                                    value={fee} 
                                    onChange={e => setFee(e.target.value)}
                                    style={{ width: '100%', padding: '0.5rem', borderRadius: '6px', border: '1px solid #ddd' }}
                                />
                                <button 
                                    onClick={handleUpdateFee}
                                    disabled={isUpdatingFee}
                                    style={{ padding: '0.5rem', background: '#3b82f6', color: 'white', border: 'none', borderRadius: '6px', cursor: 'pointer' }}
                                >
                                    {isUpdatingFee ? '...' : 'Save'}
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Today's Schedule Section */}
                    <div className="schedule-section">
                        <h2 className="section-title">Therapy Appointments</h2>
                        <div className="schedule-list">
                            {appointments.length === 0 ? (
                                <div className="empty-message">No upcoming appointments</div>
                            ) : (
                                appointments.map((appt) => (
                                    <div key={appt.id} className="schedule-item">
                                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                                            <span className="schedule-time" style={{ color: '#3b82f6' }}>{new Date(appt.date).toLocaleDateString()} at {appt.start_time.slice(0, 5)}</span>
                                            <span className="schedule-patient" style={{ marginLeft: 0, fontWeight: 700 }}>{appt.patient_name}</span>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Manage Availability Section */}
                    <div className="availability-section">
                        <h2 className="section-title">Manage Availability</h2>
                        <form className="slot-form" onSubmit={handleAddSlot}>
                            <div className="slot-input-group">
                                <label>Date</label>
                                <input type="date" value={newSlot.date} onChange={e => setNewSlot({...newSlot, date: e.target.value})} required min={new Date().toISOString().split('T')[0]} />
                            </div>
                            <div style={{ display: 'flex', gap: '0.8rem' }}>
                                <div className="slot-input-group" style={{ flex: 1 }}>
                                    <label>Start Time</label>
                                    <input type="time" value={newSlot.start_time} onChange={e => setNewSlot({...newSlot, start_time: e.target.value})} required />
                                </div>
                                <div className="slot-input-group" style={{ flex: 1 }}>
                                    <label>End Time</label>
                                    <input type="time" value={newSlot.end_time} onChange={e => setNewSlot({...newSlot, end_time: e.target.value})} required />
                                </div>
                            </div>
                            <button className="add-slot-btn" type="submit" disabled={isSavingSlot}>
                                {isSavingSlot ? 'Saving...' : '➕ Open New Slot'}
                            </button>
                        </form>

                        <h3 style={{ fontSize: '0.9rem', marginBottom: '0.8rem', color: '#4a5568' }}>Current Open Slots</h3>
                        <div className="open-slots-list">
                            {slots.filter(s => !s.is_booked).length === 0 ? (
                                <p style={{ fontSize: '0.8rem', color: '#a0aec0', fontStyle: 'italic' }}>No open slots</p>
                            ) : (
                                slots.filter(s => !s.is_booked).map(slot => (
                                    <div key={slot.id} className="slot-tag">
                                        <span>{new Date(slot.date).toLocaleDateString()} {slot.start_time.slice(0, 5)}</span>
                                        <button className="delete-slot-btn" onClick={() => handleDeleteSlot(slot.id)}>✕</button>
                                    </div>
                                ))
                            )}
                        </div>
                    </div>

                    {/* Patient List Section */}
                    <div className="patient-list-section">
                        <h2 className="section-title">Patient List</h2>
                        <div className="patient-list">
                            {loading ? (
                                <div className="empty-message">Loading patients...</div>
                            ) : patients.length > 0 ? (
                                patients.map((patient) => (
                                    <div key={patient.id} className="patient-item">
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: 1 }}>
                                            <span className="patient-name">{patient.full_name || patient.username}</span>
                                            {patient.has_anchored_reports && <span title="Has Blockchain Secured Records" style={{ color: '#166534', fontSize: '1rem' }}>🛡️</span>}
                                        </div>
                                        <button
                                            className="view-details-btn"
                                            onClick={() => navigate(`/patient-details/${patient.id}`)}
                                        >
                                            View Details
                                        </button>
                                    </div>
                                ))
                            ) : (
                                <div className="empty-message">No patients registered</div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            <button className="logout-btn" onClick={logout}>Logout</button>
        </div>
    );
};

export default DoctorDashboard;
