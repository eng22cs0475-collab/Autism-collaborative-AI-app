import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { registerParent, getDoctorMetadata } from '../api/authApi';
import SearchableDropdown from '../components/SearchableDropdown';

const RegisterParent = () => {
    const [formData, setFormData] = useState({
        full_name: '',
        child_name: '',
        autism_stage: '',
        supervising_doctor: '',
        hospital: '',
        city: '',
        email: '',
        parent_id: '',
        password: '',
        confirmPassword: ''
    });
    const [metadata, setMetadata] = useState({ cities: [], doctors: [] });
    const [availableDoctors, setAvailableDoctors] = useState([]);
    const [availableHospitals, setAvailableHospitals] = useState([]);
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        const fetchMetadata = async () => {
            try {
                const data = await getDoctorMetadata();
                console.log('✅ Metadata fetched successfully:', data);
                console.log('📍 Cities received:', data.cities);
                console.log('👨‍⚕️ Doctors received:', data.doctors);
                setMetadata(data);
            } catch (err) {
                console.error("❌ Failed to fetch doctor metadata", err);
                setError("Failed to load cities and doctors. Please ensure the backend server is running.");
            }
        };
        fetchMetadata();
    }, []);

    const handleChange = (e) => {
        const { name, value } = e.target;

        // Update form data
        setFormData(prev => ({ ...prev, [name]: value }));

        // When city is selected, filter available doctors
        if (name === 'city' && value) {
            const doctorsInCity = metadata.doctors.filter(d => d.city === value);
            const uniqueDoctorNames = Array.from(new Set(doctorsInCity.map(d => d.name)));
            setAvailableDoctors(uniqueDoctorNames);
            setAvailableHospitals([]);
            // Reset supervising_doctor and hospital when city changes
            setFormData(prev => ({ ...prev, supervising_doctor: '', hospital: '' }));
        }

        // When doctor is selected, filter available hospitals
        if (name === 'supervising_doctor' && value) {
            const hospitalsForDoctor = metadata.doctors
                .filter(d => d.name === value && d.city === formData.city)
                .map(d => d.hospital);

            // Get unique hospitals
            const uniqueHospitals = Array.from(new Set(hospitalsForDoctor));
            setAvailableHospitals(uniqueHospitals);

            // Auto-select hospital if only one exists
            if (uniqueHospitals.length === 1) {
                setFormData(prev => ({ ...prev, hospital: uniqueHospitals[0] }));
            } else {
                setFormData(prev => ({ ...prev, hospital: '' }));
            }
        }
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
                child_name: formData.child_name,
                autism_stage: formData.autism_stage,
                supervising_doctor: formData.supervising_doctor,
                hospital: formData.hospital,
                city: formData.city,
                parent_id: formData.parent_id
            };
            await registerParent(payload);
            alert('Parent registration successful! Please wait for admin approval before you can log in.');
            navigate('/login');
        } catch (err) {
            const errorData = err.response?.data;
            const userErrors = errorData?.user || {};
            const usernameErr = userErrors?.username?.[0] || '';
            const emailErr = userErrors?.email?.[0] || '';

            if (errorData?.parent_id) {
                setError('This Parent ID is already in use. Please choose a different one.');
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

    const renderPasswordInput = (name, label, placeholder, value) => (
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
                        color: '#667eea',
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
                    <h2 className="auth-title">Parent Registration</h2>
                    <p className="auth-subtitle">Sign up to support and track your child's journey.</p>

                    <form onSubmit={handleSubmit} className="auth-form">
                        <div className="row">
                            <div className="input-group">
                                <label>Parent Name</label>
                                <input name="full_name" type="text" placeholder="Jane Doe" value={formData.full_name} onChange={handleChange} required />
                            </div>
                            <div className="input-group">
                                <label>Child Name</label>
                                <input name="child_name" type="text" placeholder="Tommy Doe" value={formData.child_name} onChange={handleChange} required />
                            </div>
                        </div>
                        <div className="row">
                            <div className="input-group">
                                <label>Autism Current Stage</label>
                                <select name="autism_stage" value={formData.autism_stage} onChange={handleChange} required>
                                    <option value="">Select Stage</option>
                                    <option value="Level 1">Level 1 (Mild)</option>
                                    <option value="Level 2">Level 2 (Moderate)</option>
                                    <option value="Level 3">Level 3 (Severe)</option>
                                </select>
                            </div>
                            <div className="input-group">
                                <label>City</label>
                                <SearchableDropdown
                                    name="city"
                                    value={formData.city}
                                    onChange={handleChange}
                                    options={metadata.cities}
                                    placeholder="Select a city..."
                                    required
                                />
                            </div>
                        </div>
                        <div className="row">
                            <div className="input-group">
                                <label>Supervising Doctor</label>
                                <SearchableDropdown
                                    name="supervising_doctor"
                                    value={formData.supervising_doctor}
                                    onChange={handleChange}
                                    options={availableDoctors}
                                    placeholder="Select a doctor..."
                                    required
                                    disabled={!formData.city}
                                />
                            </div>
                            <div className="input-group">
                                <label>Hospital</label>
                                <SearchableDropdown
                                    name="hospital"
                                    value={formData.hospital}
                                    onChange={handleChange}
                                    options={availableHospitals}
                                    placeholder="Select a hospital..."
                                    required
                                    disabled={!formData.supervising_doctor}
                                />
                            </div>
                        </div>
                        <div className="row">
                            <div className="input-group">
                                <label>Gmail (Email)</label>
                                <input name="email" type="email" placeholder="jane@gmail.com" value={formData.email} onChange={handleChange} required />
                            </div>
                            <div className="input-group">
                                <label>Parent ID</label>
                                <input name="parent_id" type="text" placeholder="PRN123" value={formData.parent_id} onChange={handleChange} required />
                            </div>
                        </div>
                        <div className="row">
                            {renderPasswordInput("password", "Password", "••••••••", formData.password)}
                            {renderPasswordInput("confirmPassword", "Confirm Password", "••••••••", formData.confirmPassword)}
                        </div>

                        {error && <div className="error-message">{error}</div>}

                        <button type="submit" className="auth-button" disabled={isLoading}>
                            {isLoading ? 'Processing...' : 'Register as Parent'}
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
                    background: #111827; /* Dark background */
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
                    padding: 1.25rem 1.75rem; /* Further reduced padding */
                    border-radius: 12px;
                    border: 2px solid #1e293b; /* Sharp black/slate border */
                    width: 100%; 
                    max-width: 600px;
                    text-align: center;
                    display: flex;
                    flex-direction: column;
                }
                .auth-title { 
                    font-size: 1.5rem; 
                    color: #1e293b; 
                    margin-bottom: 0.1rem; /* Tightened margin */
                    font-weight: 800;
                    letter-spacing: -0.025em;
                }
                .auth-subtitle { 
                    color: #64748b; 
                    margin-bottom: 0.5rem; /* Tightened margin */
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
                .input-group input, .input-group select { 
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
                .input-group input:focus, .input-group select:focus {
                    outline: none;
                    border-color: #1e293b;
                    box-shadow: 0 0 0 3px rgba(30, 41, 59, 0.05);
                    background: #f8fafc;
                }
                .input-group input[readOnly] {
                    background: #f1f5f9;
                    color: #64748b;
                    cursor: not-allowed;
                }
                .row { display: flex; gap: 0.75rem; }
                .auth-button {
                    width: 100%; 
                    padding: 0.75rem; 
                    background: #1e293b; 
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
                    background: #0f172a; 
                    transform: translateY(-1px);
                    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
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
                .auth-footer a { color: #1e293b; text-decoration: none; font-weight: 700; }
                .auth-footer a:hover { text-decoration: underline; }
            `}} />
        </div>
    );
};

export default RegisterParent;
