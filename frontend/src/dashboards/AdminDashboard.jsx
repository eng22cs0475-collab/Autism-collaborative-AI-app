import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import adminAPI from '../api/adminApi';

const AdminDashboard = () => {
    const { user, logout } = useAuth();
    const [data, setData] = useState({ doctors: [], parents: [], patients: [] });
    const [activeTab, setActiveTab] = useState('doctors');
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [selectedItem, setSelectedItem] = useState(null);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [itemToDelete, setItemToDelete] = useState(null);
    const [showModal, setShowModal] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        try {
            setIsLoading(true);
            const users = await adminAPI.getUsers();
            setData(users);
            setError(null);
        } catch (err) {
            console.error('Failed to fetch users', err);
            setError(err.response?.data?.detail || err.message || 'Failed to fetch users. Please check your connection.');
        } finally {
            setIsLoading(false);
        }
    };

    const handleApprove = async (userId, role) => {
        try {
            await adminAPI.approveUser(userId, role, 'approve');
            setShowModal(false);
            setSelectedItem(null);
            fetchUsers();
        } catch (err) {
            alert('Approval failed');
        }
    };

    const handleReject = () => {
        setShowModal(false);
        setSelectedItem(null);
    };

    const openReview = (item, role) => {
        setSelectedItem({ ...item, role: role.slice(0, -1) });
        setShowModal(true);
    };

    const openDeleteConfirmation = (item, role) => {
        // Convert plural role to singular for backend API
        const singularRole = role === 'doctors' ? 'doctor' :
            role === 'parents' ? 'parent' :
                role === 'patients' ? 'patient' : role;
        setItemToDelete({ ...item, role: singularRole });
        setShowDeleteModal(true);
    };

    const handleDelete = async () => {
        if (!itemToDelete) return;

        console.log('=== DELETE FUNCTION CALLED ===');
        console.log('Deleting user ID:', itemToDelete.user.id);
        console.log('Role:', itemToDelete.role);

        try {
            const result = await adminAPI.deleteUser(itemToDelete.user.id, itemToDelete.role);
            console.log('Delete successful:', result);
            setShowDeleteModal(false);
            setItemToDelete(null);
            setError(null);
            // Refresh data
            const updatedData = await adminAPI.getUsers();
            setData(updatedData);
        } catch (err) {
            console.error('=== DELETE ERROR ===');
            console.error('Error object:', err);
            console.error('Error response:', err.response?.data);
            console.error('Error status:', err.response?.status);
            setError(err.response?.data?.error || 'Failed to delete user. Please try again.');
            setShowDeleteModal(false);
        }
    };

    const cancelDelete = () => {
        setShowDeleteModal(false);
        setItemToDelete(null);
    };

    const renderTable = (items, role) => {
        if (!items || items.length === 0) {
            return (
                <div className="table-container" style={{ textAlign: 'center', padding: '2rem', color: '#666' }}>
                    <p>No {role} found in the system.</p>
                </div>
            );
        }
        return (
            <div className="table-container">
                <table>
                    <thead>
                        <tr>
                            <th>Name</th>
                            {role !== 'patients' && <th>Email</th>}
                            {role === 'patients' && <th>Patient ID</th>}
                            {role === 'doctors' && <th>Specialization</th>}
                            {role === 'doctors' && <th>Hospital</th>}
                            {role === 'doctors' && <th>Emp ID</th>}
                            {role === 'doctors' && <th>City</th>}
                            {role === 'parents' && <th>Parent ID</th>}
                            {role === 'parents' && <th>Child Name</th>}
                            {role === 'parents' && <th>Autism Stage</th>}
                            {role === 'parents' && <th>Doctor</th>}
                            {role === 'parents' && <th>Hospital</th>}
                            {role === 'parents' && <th>City</th>}
                            {role === 'patients' && <th>Age</th>}
                            {role === 'patients' && <th>Parent</th>}
                            {role === 'patients' && <th>Doctor</th>}
                            {role === 'patients' && <th>Hospital</th>}
                            {role === 'patients' && <th>City</th>}
                            <th>Status</th>
                            <th>Action</th>
                            <th>Delete</th>
                        </tr>
                    </thead>
                    <tbody>
                        {items.map(item => (
                            <tr key={item.id}>
                                <td>{item.user.full_name || item.user.username}</td>
                                {role !== 'patients' && <td>{item.user.email}</td>}
                                {role === 'patients' && <td>{item.patient_id}</td>}
                                {role === 'doctors' && <td>{item.specialization}</td>}
                                {role === 'doctors' && <td>{item.hospital_name}</td>}
                                {role === 'doctors' && <td>{item.employee_id}</td>}
                                {role === 'doctors' && <td>{item.city}</td>}
                                {role === 'parents' && <td>{item.parent_id}</td>}
                                {role === 'parents' && <td>{item.child_name}</td>}
                                {role === 'parents' && <td>{item.autism_stage}</td>}
                                {role === 'parents' && <td>{item.supervising_doctor}</td>}
                                {role === 'parents' && <td>{item.hospital}</td>}
                                {role === 'parents' && <td>{item.city}</td>}
                                {role === 'patients' && <td>{item.age}</td>}
                                {role === 'patients' && <td>{item.registered_parent}</td>}
                                {role === 'patients' && <td>{item.supervising_doctor}</td>}
                                {role === 'patients' && <td>{item.hospital}</td>}
                                {role === 'patients' && <td>{item.city}</td>}
                                <td>
                                    <span className={`status-badge ${item.is_approved ? 'approved' : 'pending'}`}>
                                        {item.is_approved ? 'Approved' : 'Pending'}
                                    </span>
                                </td>
                                <td>
                                    {!item.is_approved ? (
                                        <button className="review-btn" onClick={() => openReview(item, role)}>
                                            Review
                                        </button>
                                    ) : (
                                        <span style={{ color: '#48bb78', fontWeight: 'bold' }}>✓ Verified</span>
                                    )}
                                </td>
                                <td>
                                    <button
                                        className="delete-btn"
                                        onClick={() => openDeleteConfirmation(item, role)}
                                        style={{
                                            background: '#e53e3e',
                                            color: 'white',
                                            border: 'none',
                                            padding: '0.5rem 1rem',
                                            borderRadius: '6px',
                                            cursor: 'pointer',
                                            fontWeight: '600'
                                        }}
                                    >
                                        Delete
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        );
    };

    return (
        <div className="dashboard-container">
            <nav className="dash-sidebar">
                <h2 className="logo">Admin Panel</h2>
                <div className="tab-menu">
                    <button className={activeTab === 'doctors' ? 'active' : ''} onClick={() => setActiveTab('doctors')}>Doctors</button>
                    <button className={activeTab === 'parents' ? 'active' : ''} onClick={() => setActiveTab('parents')}>Parents</button>
                    <button className={activeTab === 'patients' ? 'active' : ''} onClick={() => setActiveTab('patients')}>Patients</button>
                </div>
                <button className="logout-btn" onClick={logout}>Logout</button>
            </nav>

            <main className="dash-content">
                <header>
                    <h1>Management Dashboard</h1>
                    <p>Welcome back, {user?.username}!</p>
                </header>

                {error && <div className="error-bar">{error}</div>}
                {isLoading ? <p>Loading users...</p> : renderTable(data[activeTab], activeTab)}

                {showModal && selectedItem && (
                    <div className="modal-overlay">
                        <div className="modal-card">
                            <h3>Review Registration</h3>
                            <div className="details-grid">
                                <div className="detail-item"><strong>Full Name:</strong> {selectedItem.user.full_name}</div>
                                <div className="detail-item"><strong>Email:</strong> {selectedItem.user.email}</div>
                                {selectedItem.role === 'doctor' && (
                                    <>
                                        <div className="detail-item"><strong>Specialization:</strong> {selectedItem.specialization}</div>
                                        <div className="detail-item"><strong>Hospital:</strong> {selectedItem.hospital_name}</div>
                                        <div className="detail-item"><strong>Employee ID:</strong> {selectedItem.employee_id}</div>
                                        <div className="detail-item"><strong>City:</strong> {selectedItem.city}</div>
                                    </>
                                )}
                                {selectedItem.role === 'parent' && (
                                    <>
                                        <div className="detail-item"><strong>Parent ID:</strong> {selectedItem.parent_id}</div>
                                        <div className="detail-item"><strong>Child Name:</strong> {selectedItem.child_name}</div>
                                        <div className="detail-item"><strong>Autism Stage:</strong> {selectedItem.autism_stage}</div>
                                        <div className="detail-item"><strong>Supervising Dr:</strong> {selectedItem.supervising_doctor}</div>
                                        <div className="detail-item"><strong>Hospital:</strong> {selectedItem.hospital}</div>
                                        <div className="detail-item"><strong>City:</strong> {selectedItem.city}</div>
                                    </>
                                )}
                                {selectedItem.role === 'patient' && (
                                    <>
                                        <div className="detail-item"><strong>Patient ID:</strong> {selectedItem.patient_id}</div>
                                        <div className="detail-item"><strong>Age:</strong> {selectedItem.age}</div>
                                        <div className="detail-item"><strong>Registered Parent:</strong> {selectedItem.registered_parent}</div>
                                        <div className="detail-item"><strong>Supervising Doctor:</strong> {selectedItem.supervising_doctor}</div>
                                        <div className="detail-item"><strong>Hospital:</strong> {selectedItem.hospital}</div>
                                        <div className="detail-item"><strong>City:</strong> {selectedItem.city}</div>
                                    </>
                                )}
                            </div>
                            <div className="modal-actions">
                                <p>Approve this {selectedItem.role}?</p>
                                <div className="btn-group">
                                    <button className="confirm-btn" onClick={() => handleApprove(selectedItem.user.id, selectedItem.role)}>Yes, Approve</button>
                                    <button className="reject-btn" onClick={handleReject}>No, Cancel</button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}

                {showDeleteModal && itemToDelete && (
                    <div className="modal-overlay">
                        <div className="modal-card">
                            <h3 style={{ color: '#e53e3e' }}>⚠️ Confirm Deletion</h3>
                            <div className="details-grid">
                                <p style={{ fontSize: '1rem', marginBottom: '1rem' }}>
                                    Are you sure you want to delete <strong>{itemToDelete.user.full_name || itemToDelete.user.username}</strong>?
                                </p>
                                <p style={{ color: '#718096', fontSize: '0.9rem' }}>
                                    This action cannot be undone. All data associated with this {itemToDelete.role} will be permanently removed from the database.
                                </p>
                            </div>
                            <div className="modal-actions">
                                <div className="btn-group">
                                    <button
                                        className="reject-btn"
                                        onClick={() => {
                                            console.log('Delete button clicked!');
                                            handleDelete();
                                        }}
                                    >
                                        Yes, Delete
                                    </button>
                                    <button className="confirm-btn" onClick={cancelDelete}>No, Cancel</button>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </main>

            <style dangerouslySetInnerHTML={{
                __html: `
                .dashboard-container { display: flex; min-height: 100vh; background: #f4f7f6; color: #2d3748; }
                .dash-sidebar { width: 250px; background: #2d3748; color: white; padding: 2rem; display: flex; flex-direction: column; }
                .dash-sidebar .logo { margin-bottom: 2rem; color: #667eea; }
                .tab-menu { flex: 1; display: flex; flex-direction: column; gap: 0.5rem; }
                .tab-menu button { 
                    background: transparent; border: none; color: #a0aec0; text-align: left; 
                    padding: 0.8rem; border-radius: 8px; cursor: pointer; font-weight: 600;
                }
                .tab-menu button.active { background: #4a5568; color: white; }
                .dash-content { flex: 1; padding: 2rem; overflow-y: auto; color: #2d3748; max-width: 100%; }
                .dash-content h1 { color: #1a202c; margin-bottom: 0.5rem; }
                .dash-content p { color: #4a5568; }
                .table-container { 
                    background: white; 
                    border-radius: 12px; 
                    box-shadow: 0 4px 6px rgba(0,0,0,0.05); 
                    padding: 0.75rem; 
                    margin-top: 1rem; 
                    overflow-x: scroll;
                    max-width: 100%;
                    width: 100%;
                }
                table { 
                    width: 100%; 
                    border-collapse: collapse; 
                    table-layout: auto;
                    min-width: 1200px;
                }
                th, td { 
                    padding: 0.5rem 0.35rem; 
                    text-align: left; 
                    border-bottom: 1px solid #edf2f7; 
                    white-space: nowrap;
                    font-size: 0.8rem;
                }
                th { color: #4a5568; font-weight: 700; font-size: 0.75rem; }
                td { color: #2d3748; }
                .status-badge { padding: 0.2rem 0.5rem; border-radius: 12px; font-size: 0.7rem; font-weight: 700; }
                .status-badge.pending { background: #feebc8; color: #9c4221; }
                .status-badge.approved { background: #c6f6d5; color: #22543d; }
                .review-btn { background: #667eea; color: white; border: none; padding: 0.4rem 0.6rem; border-radius: 4px; cursor: pointer; font-weight: 600; font-size: 0.75rem; }
                .logout-btn { margin-top: auto; background: #e53e3e; color: white; border: none; padding: 0.8rem; border-radius: 8px; cursor: pointer; }
                .error-bar { background: #fee2e2; color: #b91c1c; padding: 1rem; border-radius: 8px; margin-bottom: 1rem; font-weight: 600; }
                
                /* Custom scrollbar styling */
                .table-container::-webkit-scrollbar {
                    height: 12px;
                }
                .table-container::-webkit-scrollbar-track {
                    background: #2d3748;
                    border-radius: 10px;
                }
                .table-container::-webkit-scrollbar-thumb {
                    background: #a0aec0;
                    border-radius: 10px;
                }
                .table-container::-webkit-scrollbar-thumb:hover {
                    background: #cbd5e0;
                }
                
                .modal-overlay { position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.5); display: flex; align-items: center; justify-content: center; z-index: 1000; }
                .modal-card { background: white; padding: 2rem; border-radius: 16px; width: 90%; max-width: 500px; box-shadow: 0 20px 25px rgba(0,0,0,0.1); }
                .modal-card h3 { margin-bottom: 1.5rem; color: #2d3748; }
                .details-grid { display: flex; flex-direction: column; gap: 0.8rem; margin-bottom: 2rem; border-bottom: 1px solid #edf2f7; padding-bottom: 1rem; }
                .detail-item { font-size: 0.95rem; color: #4a5568; }
                .detail-item strong { color: #2d3748; min-width: 120px; display: inline-block; }
                .modal-actions { text-align: center; }
                .modal-actions p { margin-bottom: 1rem; font-weight: 600; color: #2d3748; }
                .btn-group { display: flex; gap: 1rem; justify-content: center; }
                .confirm-btn { background: #48bb78; color: white; border: none; padding: 0.7rem 1.5rem; border-radius: 8px; cursor: pointer; font-weight: 700; transition: 0.2s; }
                .reject-btn { background: #e53e3e; color: white; border: none; padding: 0.7rem 1.5rem; border-radius: 8px; cursor: pointer; font-weight: 700; transition: 0.2s; }
                .confirm-btn:hover { background: #38a169; }
                .reject-btn:hover { background: #c53030; }
            `}} />
        </div>
    );
};

export default AdminDashboard;
