import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { loginUser, resetPassword, forgotPatientID, resetPatientID } from '../api/authApi';
import '../App.css';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [patientName, setPatientName] = useState('');
  const [patientId, setPatientId] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [selectedRole, setSelectedRole] = useState('parent');
  const [loginError, setLoginError] = useState('');
  const [resetError, setResetError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showReset, setShowReset] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);

  // Forgot Patient ID state
  const [showForgotID, setShowForgotID] = useState(false);
  const [childNameForID, setChildNameForID] = useState('');
  const [parentNameForID, setParentNameForID] = useState('');
  const [recoveredID, setRecoveredID] = useState('');
  const [newPatientID, setNewPatientID] = useState('');
  const [showResetStep, setShowResetStep] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const roles = [
    { id: 'admin', label: 'Admin', icon: '🔑' },
    { id: 'doctor', label: 'Doctor', icon: '👨‍⚕️' },
    { id: 'parent', label: 'Parent', icon: '👩‍👦' },
    { id: 'patient', label: 'Patient', icon: '🧒' }
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    // Clear any stale session data
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    
    setLoginError('');
    setResetError('');
    setIsLoading(true);

    try {
      const payload = selectedRole === 'patient'
        ? { role: 'patient', full_name: patientName, patient_id: patientId }
        : { username: email, password, role: selectedRole };

      const userData = await loginUser(payload);

      if (userData.role !== selectedRole) {
        setLoginError(`This account is not registered as a ${selectedRole}.`);
        return;
      }

      // Save token to localStorage for API requests
      localStorage.setItem('token', userData.token);
      login(userData);

      if (selectedRole === 'admin') navigate('/admin');
      else if (selectedRole === 'doctor') navigate('/doctor');
      else if (selectedRole === 'patient') navigate('/patient');
      else navigate('/parent');

    } catch (err) {
      console.error('Login Error:', err);
      if (!err.response) {
        setLoginError('Network Error: Cannot reach the server. Please check if the backend is running on port 8000.');
      } else {
        setLoginError(err.response.data?.error || `Error ${err.response.status}: ${err.response.statusText}`);
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setResetError('');

    if (newPassword !== confirmNewPassword) {
      setResetError('Passwords do not match');
      return;
    }

    setIsLoading(true);
    try {
      await resetPassword({
        email: resetEmail,
        new_password: newPassword,
        confirm_password: confirmNewPassword
      });
      alert('Password reset successful! You can now log in with your new password.');
      setShowReset(false);
      setResetEmail('');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (err) {
      setResetError(err.response?.data?.error || 'Password reset failed. Please ensure the email is correct and belongs to a Doctor, Parent, or Admin.');
    } finally {
      setIsLoading(false);
    }
  };


  const handleForgotIDSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    setIsLoading(true);
    setRecoveredID('');
    try {
      const data = await forgotPatientID({ child_name: childNameForID, parent_name: parentNameForID });
      setRecoveredID(data.patient_id);
      setShowResetStep(true);
    } catch (err) {
      setLoginError(err.response?.data?.error || 'Could not find patient. Please check the details provided.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleResetIDSubmit = async (e) => {
    e.preventDefault();
    setLoginError('');
    setIsLoading(true);
    try {
      await resetPatientID({
        child_name: childNameForID,
        parent_name: parentNameForID,
        new_patient_id: newPatientID
      });
      setPatientId(newPatientID);
      setShowForgotID(false);
      setShowResetStep(false);
      setRecoveredID('');
      setNewPatientID('');
      setChildNameForID('');
      setParentNameForID('');
      alert('Patient ID updated successfully! You can now login with your new ID.');
    } catch (err) {
      setLoginError(err.response?.data?.error || 'Could not reset ID. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleRoleChange = (roleId) => {
    setSelectedRole(roleId);
    setLoginError('');
    setResetError('');
  };

  return (
    <div className="login-page">
      <div className="login-card">
        <h2 className="login-title">AI Autism Care</h2>
        <p className="login-subtitle">Welcome back! Please login to your account.</p>

        <div className="role-selector">
          {roles.map(role => (
            <button
              key={role.id}
              type="button"
              className={`role-tab ${selectedRole === role.id ? 'active' : ''}`}
              onClick={() => handleRoleChange(role.id)}
            >
              <span className="role-icon">{role.icon}</span>
              <span className="role-label">{role.label}</span>
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          {selectedRole === 'patient' ? (
            <>
              <div className="input-group">
                <label>Patient Name</label>
                <input
                  type="text"
                  placeholder="Enter patient name"
                  value={patientName}
                  onChange={(e) => setPatientName(e.target.value)}
                  required
                />
              </div>
              <div className="input-group">
                <label>Patient ID</label>
                <input
                  type="text"
                  placeholder="Enter patient ID"
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  required
                />
              </div>
              <div style={{ textAlign: 'right', marginTop: '-0.5rem', marginBottom: '1rem' }}>
                <button
                  type="button"
                  onClick={() => setShowForgotID(true)}
                  style={{ background: 'none', border: 'none', color: '#667eea', fontSize: '0.8rem', cursor: 'pointer', fontWeight: '600' }}
                >
                  Forgot ID?
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="input-group">
                <label>Email Address</label>
                <input
                  type="text"
                  placeholder="Enter your email or username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="input-group">
                <label>Password</label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    style={{ width: '100%', paddingRight: '3rem' }}
                  />
                  <button
                    type="button"
                    className="show-password-btn"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      position: 'absolute',
                      right: '0.8rem',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: '#667eea',
                      fontSize: '0.9rem',
                      fontWeight: '600'
                    }}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
                {['doctor', 'parent', 'admin'].includes(selectedRole) && (
                  <div style={{ textAlign: 'right', marginTop: '-0.5rem', marginBottom: '1rem' }}>
                    <button
                      type="button"
                      onClick={() => setShowReset(true)}
                      style={{ background: 'none', border: 'none', color: '#667eea', fontSize: '0.8rem', cursor: 'pointer', fontWeight: '600' }}
                    >
                      Forgot Password?
                    </button>
                  </div>
                )}
              </div>
            </>
          )}

          {loginError && <div className="error-message">{loginError}</div>}

          <button type="submit" className="login-button" disabled={isLoading}>
            {isLoading ? 'Logging in...' : 'Sign In'}
          </button>
        </form>

        <div className="login-footer">
          Don't have an account? <a href="/register">Sign up</a>
        </div>

        {showReset && (
          // Existing Reset Password Modal ...
          <div className="reset-overlay">
            <div className="reset-card">
              <h3>Reset Password</h3>
              <p>For Doctors, Parents, and Admins</p>
              <form onSubmit={handleResetSubmit}>
                <div className="input-group">
                  <label>Registered Email</label>
                  <input
                    type="email"
                    placeholder="your@email.com"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="input-group">
                  <label>New Password</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showResetPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      required
                      style={{ width: '100%', paddingRight: '3rem' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowResetPassword(!showResetPassword)}
                      style={{
                        position: 'absolute',
                        right: '0.8rem',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        color: '#667eea',
                        fontSize: '0.8rem',
                        fontWeight: '600'
                      }}
                    >
                      {showResetPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>
                <div className="input-group">
                  <label>Confirm New Password</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showResetPassword ? "text" : "password"}
                      placeholder="••••••••"
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      required
                      style={{ width: '100%', paddingRight: '3rem' }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowResetPassword(!showResetPassword)}
                      style={{
                        position: 'absolute',
                        right: '0.8rem',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        color: '#667eea',
                        fontSize: '0.8rem',
                        fontWeight: '600'
                      }}
                    >
                      {showResetPassword ? "Hide" : "Show"}
                    </button>
                  </div>
                </div>
                {resetError && <div className="error-message">{resetError}</div>}
                <div className="reset-actions">
                  <button type="submit" className="login-button" disabled={isLoading}>
                    {isLoading ? 'Resetting...' : 'Change Password'}
                  </button>
                  <button type="button" className="cancel-btn" onClick={() => setShowReset(false)}>Cancel</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {showForgotID && (
          <div className="reset-overlay">
            <div className="reset-card">
              <h3>{showResetStep ? 'Reset Patient ID' : 'Forgot Patient ID'}</h3>
              <p>{showResetStep ? 'Enter a new Patient ID' : 'Enter child and parent details to retrieve ID'}</p>

              {!showResetStep ? (
                <form onSubmit={handleForgotIDSubmit}>
                  <div className="input-group">
                    <label>Child's Full Name</label>
                    <input
                      type="text"
                      placeholder="Enter child's full name"
                      value={childNameForID}
                      onChange={(e) => setChildNameForID(e.target.value)}
                      required
                    />
                  </div>
                  <div className="input-group">
                    <label>Registered Parent Name</label>
                    <input
                      type="text"
                      placeholder="Enter parent name"
                      value={parentNameForID}
                      onChange={(e) => setParentNameForID(e.target.value)}
                      required
                    />
                  </div>

                  {loginError && <div className="error-message">{loginError}</div>}

                  <div className="reset-actions">
                    <button type="submit" className="login-button" disabled={isLoading}>
                      {isLoading ? 'Searching...' : 'Find My ID'}
                    </button>
                    <button
                      type="button"
                      className="cancel-btn"
                      onClick={() => {
                        setShowForgotID(false);
                        setRecoveredID('');
                        setLoginError('');
                        setChildNameForID('');
                        setParentNameForID('');
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleResetIDSubmit}>
                  <div className="success-message" style={{
                    background: '#c6f6d5',
                    color: '#22543d',
                    padding: '1rem',
                    borderRadius: '8px',
                    marginBottom: '1rem',
                    fontWeight: 'bold'
                  }}>
                    Current Patient ID: {recoveredID}
                  </div>

                  <div className="input-group">
                    <label>New Patient ID</label>
                    <input
                      type="text"
                      placeholder="Enter new Patient ID"
                      value={newPatientID}
                      onChange={(e) => setNewPatientID(e.target.value)}
                      required
                    />
                  </div>

                  {loginError && <div className="error-message">{loginError}</div>}

                  <div className="reset-actions">
                    <button type="submit" className="login-button" disabled={isLoading}>
                      {isLoading ? 'Updating...' : 'Update ID'}
                    </button>
                    <button
                      type="button"
                      className="cancel-btn"
                      onClick={() => {
                        setShowForgotID(false);
                        setShowResetStep(false);
                        setRecoveredID('');
                        setNewPatientID('');
                        setLoginError('');
                        setChildNameForID('');
                        setParentNameForID('');
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        )}
      </div>

      <style dangerouslySetInnerHTML={{
        __html: `
        .login-page {
          display: flex;
          justify-content: center;
          align-items: center;
          height: 100vh;
          width: 100vw;
          background: #cbd5e1; /* Deeper whitish grey base */
          background-image: 
            radial-gradient(circle at 20% 30%, #ffffff 0%, transparent 70%),
            radial-gradient(circle at 80% 70%, #94a3b8 0%, transparent 70%),
            linear-gradient(135deg, rgba(255, 255, 255, 0.4) 0%, rgba(148, 163, 184, 0.2) 100%);
          transition: background 0.5s ease;
          font-family: 'Inter', sans-serif;
          position: relative;
          overflow: hidden;
        }
        .login-page::before {
          content: "";
          position: absolute;
          top: -50%;
          left: -50%;
          width: 200%;
          height: 200%;
          background: repeating-linear-gradient(
            45deg,
            transparent,
            transparent 100px,
            rgba(255, 255, 255, 0.3) 100px,
            rgba(255, 255, 255, 0.3) 101px
          );
          pointer-events: none;
          opacity: 0.2;
        }
        .login-card {
          background: rgba(203, 213, 225, 0.95); /* Increased greyish tone */
          padding: 1.75rem 2.25rem; /* Reduced vertical padding */
          border-radius: 24px;
          border: 2px solid #000000; /* Sharp Black Border */
          box-shadow: 
            0 20px 40px rgba(0, 0, 0, 0.15),
            inset 0 0 0 1px rgba(255, 255, 255, 0.4);
          width: 100%;
          max-width: 400px;
          text-align: center;
          backdrop-filter: blur(25px);
          position: relative;
          max-height: 98vh;
          overflow-y: auto;
        }
        .login-title {
          font-size: 1.75rem; /* Slightly smaller */
          color: #0f172a;
          margin-bottom: 0.25rem;
          font-weight: 800;
          letter-spacing: -0.025em;
        }
        .login-subtitle {
          color: #475569;
          margin-bottom: 1.25rem; /* Reduced margin */
          font-size: 0.9rem;
          font-weight: 400;
        }
        .role-selector {
          display: grid;
          grid-template-columns: repeat(2, 1fr);
          gap: 0.6rem;
          margin-bottom: 1.25rem; /* Reduced margin */
        }
        .role-tab {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 0.5rem;
          padding: 0.6rem; /* Reduced padding */
          background: #f1f5f9;
          border: 1px solid #cbd5e1;
          border-radius: 10px;
          cursor: pointer;
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
          font-size: 0.85rem;
          font-weight: 600;
          color: #475569;
        }
        .role-tab:hover {
          background: #e2e8f0;
          border-color: #94a3b8;
          color: #0f172a;
        }
        .role-tab.active {
          background: #1e293b; /* More professional dark selection */
          color: white;
          border-color: #000000;
          box-shadow: 0 4px 10px rgba(0, 0, 0, 0.2);
        }
        .role-icon {
          font-size: 1rem;
        }
        .input-group {
          text-align: left;
          margin-bottom: 0.75rem; /* Reduced margin */
        }
        .input-group label {
          display: block;
          margin-bottom: 0.3rem; /* Reduced margin */
          color: #1e293b;
          font-weight: 700;
          font-size: 0.85rem;
        }
        .input-group input {
          width: 100%;
          padding: 0.7rem 0.9rem; /* Reduced padding */
          border: 1px solid #94a3b8;
          border-radius: 10px;
          font-size: 0.95rem;
          transition: all 0.2s;
          box-sizing: border-box;
          background: #ffffff;
          color: #0f172a;
          font-family: inherit;
        }
        .input-group input:focus {
          outline: none;
          border-color: #000000;
          background: #ffffff;
          box-shadow: 0 0 0 4px rgba(0, 0, 0, 0.05);
        }
        .show-password-btn {
          color: #1e293b !important;
        }
        .login-button {
          width: 100%;
          padding: 0.8rem; /* Reduced padding */
          background: #0f172a;
          color: white;
          border: 1px solid #000000;
          border-radius: 10px;
          font-size: 1rem;
          font-weight: 700;
          cursor: pointer;
          transition: all 0.3s;
          margin-top: 0.75rem;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
        }
        .login-button:hover {
          transform: translateY(-2px);
          background: #000000;
          box-shadow: 0 6px 15px rgba(0, 0, 0, 0.3);
        }
        .login-button:active {
          transform: translateY(0);
        }
        .login-button:disabled {
          background: #94a3b8;
          box-shadow: none;
          cursor: not-allowed;
          filter: none;
        }
        .error-message {
          color: #dc2626;
          font-size: 0.85rem;
          margin-bottom: 0.75rem;
          padding: 0.5rem;
          background: #fef2f2;
          border-radius: 6px;
          border: 1px solid #fee2e2;
        }
        .login-footer {
          margin-top: 1.25rem; /* Reduced margin */
          font-size: 0.85rem;
          color: #475569;
        }
        .login-footer a {
          color: #6366f1;
          text-decoration: none;
          font-weight: 700;
          transition: color 0.2s;
        }
        .login-footer a:hover {
          color: #4f46e5;
          text-decoration: underline;
        }
        .reset-overlay {
          position: fixed;
          top: 0; left: 0; right: 0; bottom: 0;
          background: rgba(15, 23, 42, 0.3);
          display: flex;
          align-items: center;
          justify-content: center;
          z-index: 1000;
          backdrop-filter: blur(8px);
        }
        .reset-card {
          background: #ffffff;
          padding: 2.5rem;
          border-radius: 24px;
          width: 90%;
          max-width: 400px;
          box-shadow: 0 25px 50px rgba(0,0,0,0.1);
          border: 1px solid #e2e8f0;
        }
        .reset-card h3 { margin-bottom: 0.5rem; color: #1e293b; font-weight: 800; }
        .reset-card p { margin-bottom: 2rem; font-size: 0.9rem; color: #64748b; }
        .reset-actions { display: flex; flex-direction: column; gap: 0.75rem; margin-top: 1.5rem; }
        .cancel-btn { 
          background: transparent; 
          border: none; 
          color: #64748b; 
          padding: 0.75rem; 
          cursor: pointer; 
          font-weight: 700;
          transition: color 0.2s;
        }
        .cancel-btn:hover {
          color: #1e293b;
        }
      `}} />
    </div>
  );
};

export default Login;
