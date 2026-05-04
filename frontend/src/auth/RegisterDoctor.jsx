import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { registerDoctor } from '../api/authApi';

const RegisterDoctor = () => {
    const [formData, setFormData] = useState({
        full_name: '',
        employee_id: '',
        hospital_name: '',
        specialization: '',
        city: '',
        email: '',
        password: '',
        confirmPassword: ''
    });
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();

    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (formData.password !== formData.confirmPassword) {
            return setError('Passwords do not match');
        }
        setError('');
        setIsLoading(true);

        try {
            const payload = {
                user: {
                    full_name: formData.full_name,
                    email: formData.email,
                    password: formData.password
                },
                specialization: formData.specialization,
                employee_id: formData.employee_id,
                hospital_name: formData.hospital_name,
                city: formData.city
            };
            await registerDoctor(payload);
            alert('Registration successful! Please wait for admin approval before you can log in.');
            navigate('/login');
        } catch (err) {
            const errorData = err.response?.data;
            const userErrors = errorData?.user || {};
            const usernameErr = userErrors?.username?.[0] || '';
            const emailErr = userErrors?.email?.[0] || '';

            if (errorData?.employee_id) {
                setError('This Employee ID is already in use. Please use a different one.');
            } else if (
                usernameErr.toLowerCase().includes('already exists') ||
                emailErr.toLowerCase().includes('already exists')
            ) {
                setError('This email is already registered. Try logging in or use a different email.');
            } else if (usernameErr || emailErr) {
                setError(usernameErr || emailErr);
            } else if (errorData?.error) {
                setError(errorData.error);
            } else {
                setError('Registration failed. Please check all fields and try again.');
            }
        } finally {
            setIsLoading(false);
        }
    };

    const PasswordInput = ({ name, label, placeholder, value }) => (
        <div className="input-group">
            <label>{label}</label>
            <div style={{ position: 'relative' }}>
                <input
                    name={name}
                    type={showPassword ? "text" : "password"}
                    placeholder={placeholder}
                    value={value}
                    onChange={handleChange}
                    required
                    style={{ width: '100%', paddingRight: '3rem' }}
                />
                <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                        position: 'absolute',
                        right: '0.8rem',
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        color: '#4facfe',
                        fontSize: '0.8rem',
                        fontWeight: '600'
                    }}
                >
                    {showPassword ? "Hide" : "Show"}
                </button>
            </div>
        </div>
    );

    return (
        <div className="auth-page">
            <div className="hue-container">
                <div className="auth-card">
                    <h2 className="auth-title">Doctor Registration</h2>
                    <p className="auth-subtitle">Create your professional account to manage patients.</p>

                    <form onSubmit={handleSubmit} className="auth-form">
                        <div className="input-group">
                            <label>Full Name</label>
                            <input name="full_name" type="text" placeholder="Dr. John Doe" value={formData.full_name} onChange={handleChange} required />
                        </div>
                        <div className="row">
                            <div className="input-group">
                                <label>Employee ID</label>
                                <input name="employee_id" type="text" placeholder="EMP12345" value={formData.employee_id} onChange={handleChange} required />
                            </div>
                            <div className="input-group">
                                <label>Specialist (Specialization)</label>
                                <input name="specialization" type="text" placeholder="e.g. Neurologist" value={formData.specialization} onChange={handleChange} required />
                            </div>
                        </div>
                        <div className="row">
                            <div className="input-group">
                                <label>Hospital Name</label>
                                <input name="hospital_name" type="text" placeholder="City Medical Center" value={formData.hospital_name} onChange={handleChange} required />
                            </div>
                            <div className="input-group">
                                <label>City</label>
                                <input name="city" type="text" placeholder="New York" value={formData.city} onChange={handleChange} required />
                            </div>
                        </div>
                        <div className="input-group">
                            <label>Gmail (Email)</label>
                            <input name="email" type="email" placeholder="john@gmail.com" value={formData.email} onChange={handleChange} required />
                        </div>

                        <div className="row">
                            <PasswordInput name="password" label="Password" placeholder="••••••••" value={formData.password} />
                            <PasswordInput name="confirmPassword" label="Confirm Password" placeholder="••••••••" value={formData.confirmPassword} />
                        </div>

                        {error && <div className="error-message">{error}</div>}

                        <button type="submit" className="auth-button" disabled={isLoading}>
                            {isLoading ? 'Processing...' : 'Register as Doctor'}
                        </button>
                    </form>

                    <div className="auth-footer">
                        Back to <Link to="/register">Role Selection</Link>
                    </div>
                </div>
            </div>

            <style dangerouslySetInnerHTML={{
                __html: `
                .auth-page {
                    min-height: 100vh;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    background: #111827; /* Dark elegant background */
                    font-family: 'Inter', sans-serif;
                    box-sizing: border-box;
                    width: 100vw;
                    padding: 1rem;
                }
                .hue-container {
                    background: #cbd5e1; /* Bluish-grey hue */
                    background-image: 
                        radial-gradient(at 0% 0%, #a5b4fc 0, transparent 50%), 
                        radial-gradient(at 100% 100%, #bfdbfe 0, transparent 50%);
                    padding: 1rem 5rem; /* Increased horizontal breadth */
                    border-radius: 16px;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    width: auto;
                    box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.3);
                }
                .auth-card {
                    background: white; 
                    padding: 1.25rem 1.75rem; /* Reduced padding */
                    border-radius: 12px;
                    border: 2px solid #2563eb; /* Sharp blue border */
                    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
                    width: 100%; 
                    max-width: 550px;
                    text-align: center;
                    display: flex;
                    flex-direction: column;
                }
                .auth-title { 
                    font-size: 1.5rem; 
                    color: #1e293b; 
                    margin-bottom: 0.1rem; /* Reduced margin */
                    font-weight: 800;
                    letter-spacing: -0.025em;
                }
                .auth-subtitle { 
                    color: #64748b; 
                    margin-bottom: 0.5rem; /* Reduced margin */
                    font-size: 0.9rem; 
                }
                .input-group { text-align: left; margin-bottom: 0.4rem; flex: 1; }
                .input-group label { 
                    display: block; 
                    margin-bottom: 0.25rem; 
                    color: #334155; 
                    font-weight: 600; 
                    font-size: 0.8rem; 
                }
                .input-group input { 
                    width: 100%; 
                    padding: 0.6rem 0.8rem; 
                    border: 1px solid #cbd5e1; 
                    border-radius: 8px; 
                    box-sizing: border-box; 
                    background: #ffffff; 
                    color: #1e293b; 
                    font-family: inherit;
                    font-size: 0.95rem;
                    transition: all 0.2s;
                }
                .input-group input:focus {
                    outline: none;
                    border-color: #2563eb;
                    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
                    background: #f8fafc;
                }
                .row { display: flex; gap: 0.75rem; }
                .auth-button {
                    width: 100%; 
                    padding: 0.75rem; 
                    background: #2563eb; 
                    color: white;
                    border: none; 
                    border-radius: 8px; 
                    font-weight: 700; 
                    font-size: 1rem;
                    cursor: pointer; 
                    transition: all 0.2s; 
                    margin-top: 1rem;
                }
                .auth-button:hover { 
                    background: #1d4ed8; 
                    transform: translateY(-1px);
                    box-shadow: 0 4px 12px rgba(37, 99, 235, 0.2);
                }
                .auth-button:active {
                    transform: translateY(0);
                }
                .error-message { 
                    color: #dc2626; 
                    font-size: 0.875rem; 
                    margin-top: 1rem;
                    padding: 0.5rem;
                    background: #fef2f2;
                    border-radius: 6px;
                    border: 1px solid #fee2e2;
                }
                .auth-footer { margin-top: 1.25rem; font-size: 0.875rem; color: #64748b; }
                .auth-footer a { color: #2563eb; text-decoration: none; font-weight: 700; }
                .auth-footer a:hover { text-decoration: underline; }
            `}} />
        </div>
    );
};

export default RegisterDoctor;
