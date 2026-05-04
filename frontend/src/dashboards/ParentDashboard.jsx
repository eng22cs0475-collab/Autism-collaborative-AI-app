import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Routes, Route, useNavigate } from 'react-router-dom';
import SpeechTherapy from './SpeechTherapy';
import AppDescription from './AppDescription';
import ManualGuidelines from './ManualGuidelines';
import ParentProfile from './ParentProfile';
import ParentTasks from './ParentTasks';
import ChildTodoList from './ChildTodoList';
import ProgressReport from './ProgressReport';
import ParentFeedback from './ParentFeedback';
import TherapyScheduling from './TherapyScheduling';
import RealtimeChat from '../components/RealtimeChat';
import axios from 'axios';

const ParentDashboard = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const [isChatOpen, setIsChatOpen] = React.useState(false);
    const [patientId, setPatientId] = React.useState(null);
    const [isLoadingLinkage, setIsLoadingLinkage] = React.useState(true);

    React.useEffect(() => {
        const fetchPatientId = async () => {
            try {
                const token = localStorage.getItem('token');
                const response = await axios.get('http://localhost:8000/api/patients/my-child/', {
                    headers: { Authorization: `Token ${token}` }
                });
                if (response.data && response.data.patient_id) {
                    setPatientId(response.data.patient_id);
                }
            } catch (error) {
                console.error('Error fetching patient id for chat:', error);
            } finally {
                setIsLoadingLinkage(false);
            }
        };
        fetchPatientId();
    }, []);

    const handleOpenChat = () => {
        if (!patientId) {
            if (isLoadingLinkage) {
                alert("Loading child profile details... one moment.");
            } else {
                alert("Clinical Linkage Error: Your account is not yet linked to a child's clinical profile. Please contact the administrator.");
            }
            return;
        }
        setIsChatOpen(true);
    };

    return (
        <div className="parent-dashboard">
            {/* Left Sidebar - Hidden for doctors */}
            {user?.role !== 'doctor' && (
                <aside className="parent-sidebar">
                    <div className="sidebar-section cursor-pointer hover:bg-white/80 transition-colors" onClick={handleOpenChat}>
                        <div className="icon-with-text">
                            <span className="large-icon">💬</span>
                            <span className="text">Chat with doctor</span>
                        </div>
                    </div>
                    <div className="sidebar-section cursor-pointer hover:bg-white/80 transition-colors" onClick={() => navigate('/parent/todo')}>
                        <h4 className="section-title">Update to do<br />list of child</h4>
                        <div className="empty-space"></div>
                    </div>
                    <div className="sidebar-section cursor-pointer hover:bg-white/80 transition-colors" onClick={() => navigate('/parent/tasks')}>
                        <h4 className="section-title">View your task</h4>
                        <div className="empty-space"></div>
                    </div>
                    <button className="logout-btn-sidebar" onClick={logout}>Logout</button>
                </aside>
            )}

            {/* Main Content */}
            <main className="parent-main-content">
                <Routes>
                    <Route path="/" element={<ParentHome user={user} navigate={navigate} handleOpenChat={handleOpenChat} />} />
                    <Route path="/speech-therapy" element={<SpeechTherapy />} />
                    <Route path="/app-description" element={<AppDescription />} />
                    <Route path="/manual-guidelines" element={<ManualGuidelines />} />
                    <Route path="/profile" element={<ParentProfile />} />
                    <Route path="/tasks" element={<ParentTasks />} />
                    <Route path="/todo" element={<ChildTodoList />} />
                    <Route path="/progress" element={<ProgressReport />} />
                    <Route path="/feedback" element={<ParentFeedback />} />
                    <Route path="/scheduling" element={<TherapyScheduling />} />
                </Routes>
            </main>

            {isChatOpen && patientId && (
                <RealtimeChat 
                    patientId={patientId}
                    onClose={() => setIsChatOpen(false)}
                    currentUser={user}
                />
            )}

            <style dangerouslySetInnerHTML={{
                __html: `
                * { margin: 0; padding: 0; box-sizing: border-box; }

                .parent-dashboard {
                    display: flex;
                    height: 100vh;
                    background: #f0f4f8;
                    font-family: 'Inter', -apple-system, sans-serif;
                    overflow: hidden;
                }

                /* Sidebar */
                .parent-sidebar {
                    width: 200px;
                    background: #e8eef7;
                    padding: 1.2rem 1rem;
                    display: flex;
                    flex-direction: column;
                    gap: 1rem;
                    overflow-y: auto;
                }

                .sidebar-section {
                    background: white;
                    padding: 0.9rem;
                    border-radius: 10px;
                    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
                }

                .sidebar-section.emergency {
                    background: linear-gradient(135deg, #e8eef7 0%, #dfe8f3 100%);
                }

                .section-title {
                    font-size: 0.75rem;
                    font-weight: 700;
                    color: #2d3748;
                    line-height: 1.3;
                    margin-bottom: 0.6rem;
                }

                .icons-row {
                    display: flex;
                    gap: 0.6rem;
                    justify-content: center;
                }

                .icons-row .icon {
                    font-size: 1.5rem;
                    cursor: pointer;
                }

                .icon-with-text {
                    display: flex;
                    align-items: center;
                    gap: 0.6rem;
                }

                .large-icon {
                    font-size: 1.5rem;
                }

                .icon-with-text .text {
                    font-weight: 600;
                    color: #2d3748;
                    font-size: 0.8rem;
                }

                .empty-space {
                    height: 25px;
                }

                .logout-btn-sidebar {
                    margin-top: auto;
                    padding: 0.6rem;
                    background: #4a5568;
                    color: white;
                    border: none;
                    border-radius: 8px;
                    font-weight: 600;
                    cursor: pointer;
                    transition: all 0.2s;
                    font-size: 0.8rem;
                }

                .logout-btn-sidebar:hover {
                    background: #2d3748;
                }

                /* Main Content */
                .parent-main-content {
                    flex: 1;
                    padding: 1.5rem;
                    overflow-y: auto;
                    display: flex;
                    flex-direction: column;
                }

                .parent-greeting {
                    margin-bottom: 0.8rem;
                    flex-shrink: 0;
                }

                .parent-greeting h2 {
                    font-size: 1.2rem;
                    color: #2d3748;
                    font-weight: 700;
                }

                .dashboard-title {
                    font-size: 1.6rem;
                    font-weight: 800;
                    color: #1a202c;
                    margin-bottom: 1.2rem;
                    letter-spacing: 0.05em;
                    flex-shrink: 0;
                }

                /* Cards Grid */
                .cards-grid {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 1.2rem;
                    flex: 1;
                    overflow: hidden;
                }

                .dashboard-card {
                    background: white;
                    padding: 1.2rem;
                    border-radius: 12px;
                    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.08);
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    justify-content: center;
                    text-align: center;
                    cursor: pointer;
                    transition: all 0.3s ease;
                    min-height: 160px;
                }

                .dashboard-card:hover {
                    box-shadow: 0 8px 16px rgba(0, 0, 0, 0.12);
                    transform: translateY(-4px);
                }

                .dashboard-card .card-icon {
                    font-size: 2.2rem;
                    margin-bottom: 0.6rem;
                    opacity: 0.8;
                }

                .dashboard-card h3 {
                    font-size: 0.85rem;
                    font-weight: 700;
                    color: #2d3748;
                    line-height: 1.4;
                }

                .dashboard-card.highlight-card {
                    background: linear-gradient(135deg, #ffffff 0%, #f0f7ff 100%);
                    border: 2px solid #3b82f6;
                    position: relative;
                }

                .card-badge {
                    position: absolute;
                    top: 10px;
                    right: 10px;
                    background: #3b82f6;
                    color: white;
                    font-size: 0.6rem;
                    padding: 2px 8px;
                    border-radius: 10px;
                    font-weight: 800;
                    text-transform: uppercase;
                }

                /* Scrollbar for sidebar */
                .parent-sidebar::-webkit-scrollbar {
                    width: 6px;
                }

                .parent-sidebar::-webkit-scrollbar-track {
                    background: transparent;
                }

                .parent-sidebar::-webkit-scrollbar-thumb {
                    background: #cbd5e0;
                    border-radius: 3px;
                }

                .parent-sidebar::-webkit-scrollbar-thumb:hover {
                    background: #a0aec0;
                }

                /* Responsive */
                @media (max-width: 1200px) {
                    .cards-grid {
                        grid-template-columns: repeat(2, 1fr);
                        gap: 1rem;
                    }

                    .dashboard-card {
                        min-height: 150px;
                        padding: 1rem;
                    }
                }

                @media (max-width: 768px) {
                    .parent-dashboard {
                        flex-direction: column;
                    }

                    .parent-sidebar {
                        width: 100%;
                        flex-direction: row;
                        flex-wrap: wrap;
                        gap: 0.8rem;
                        max-height: 100px;
                        overflow-x: auto;
                    }

                    .sidebar-section {
                        flex: 0 0 auto;
                        min-width: 120px;
                    }

                    .cards-grid {
                        grid-template-columns: 1fr;
                        gap: 0.8rem;
                    }
                    .dashboard-title {
                        font-size: 1.3rem;
                        margin-bottom: 0.8rem;
                    }

                    .task-list {
                        list-style: none;
                        padding: 0;
                        margin: 0;
                    }

                    .task-list li {
                        font-size: 0.7rem;
                        color: #4a5568;
                        padding: 4px 0;
                        border-bottom: 1px solid #edf2f7;
                        display: flex;
                        align-items: center;
                        gap: 4px;
                    }

                    .task-list li:last-child {
                        border-bottom: none;
                    }
                `
            }} />
        </div>
    );
};

const ParentHome = ({ user, navigate, handleOpenChat }) => {
    return (
        <>
            {/* Parent Name Greeting - Hidden for doctors */}
            {user?.role !== 'doctor' && (
                <div className="parent-greeting">
                    <h2>Hello parent {user?.full_name || user?.username}! 👋</h2>
                </div>
            )}

            {/* Dashboard Title */}
            <h1 className="dashboard-title">PARENT DASHBOARD</h1>

            {/* Cards Grid */}
            <div className="cards-grid">
                <div className="dashboard-card" onClick={() => navigate('/parent/app-description')}>
                    <div className="card-icon">📄</div>
                    <h3>App Description</h3>
                </div>

                <div className="dashboard-card" onClick={() => navigate('/parent/manual-guidelines')}>
                    <div className="card-icon">📖</div>
                    <h3>Manual Guidelines</h3>
                </div>

                 <div className="dashboard-card" onClick={() => navigate('/parent/profile')}>
                    <div className="card-icon">👤</div>
                    <h3>Profile</h3>
                </div>

                <div className="dashboard-card">
                    <div className="card-icon">📚</div>
                    <h3>Upload study progress<br />tracker material</h3>
                </div>

                <div className="dashboard-card" onClick={() => navigate('/parent/scheduling')}>
                    <div className="card-icon">📅</div>
                    <h3>Therapy Scheduling</h3>
                </div>

                <div className="dashboard-card" onClick={() => navigate('/parent/medical-files')}>
                    <div className="card-icon">📁</div>
                    <h3>Upload Medical Files</h3>
                </div>

                <div className="dashboard-card" onClick={() => navigate('/parent/progress')}>
                    <div className="card-icon">📊</div>
                    <h3>View Progress<br />Report</h3>
                </div>

                <div className="dashboard-card" onClick={() => navigate('/parent/feedback')}>
                    <div className="card-icon">💼</div>
                    <h3>Give Feedback</h3>
                </div>

                <div className="dashboard-card" onClick={handleOpenChat}>
                    <div className="card-icon">💬</div>
                    <h3>Chat with Doctor</h3>
                </div>
            </div>
        </>
    );
};

export default ParentDashboard;
