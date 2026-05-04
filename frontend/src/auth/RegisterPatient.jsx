import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { registerPatient, getRegisteredChildren } from '../api/authApi';
import SearchableDropdown from '../components/SearchableDropdown';

const RegisterPatient = () => {
    const [formData, setFormData] = useState({
        full_name: '',
        registered_parent: '',
        supervising_doctor_id: '',  // Store doctor ID instead of name
        city: '',
        hospital: '',
        age: '',
        patient_id: ''
    });
    const [metadata, setMetadata] = useState([]);
    const [availableParents, setAvailableParents] = useState([]);
    const [availableDoctors, setAvailableDoctors] = useState([]);
    const [availableCities, setAvailableCities] = useState([]);
    const [availableHospitals, setAvailableHospitals] = useState([]);
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const navigate = useNavigate();

    useEffect(() => {
        const fetchData = async () => {
            try {
                const data = await getRegisteredChildren();
                setMetadata(data);
            } catch (err) {
                console.error('Failed to fetch patient metadata:', err);
            }
        };
        fetchData();
    }, []);

    const handleChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));

        if (name === 'full_name') {
            const filtered = metadata.filter(m => m.child_name === value);
            setAvailableParents([...new Set(filtered.map(m => m.parent_name))]);
            // Extract unique doctor objects by ID
            const uniqueDoctors = filtered
                .map(m => m.doctor)
                .filter(doc => doc && doc.id)
                .reduce((acc, doc) => {
                    if (!acc.find(d => d.id === doc.id)) acc.push(doc);
                    return acc;
                }, []);
            setAvailableDoctors(uniqueDoctors);
            setAvailableCities([...new Set(filtered.map(m => m.city))]);
            setAvailableHospitals([...new Set(filtered.map(m => m.hospital))]);

            setFormData(prev => ({
                ...prev,
                registered_parent: '',
                supervising_doctor_id: '',
                city: '',
                hospital: ''
            }));

            // Auto-select if only one option exists
            if (filtered.length === 1 && filtered[0].doctor) {
                setFormData(prev => ({
                    ...prev,
                    registered_parent: filtered[0].parent_name,
                    supervising_doctor_id: filtered[0].doctor.id,
                    city: filtered[0].city,
                    hospital: filtered[0].hospital
                }));
            }
        }

        if (name === 'registered_parent') {
            const filtered = metadata.filter(m => m.child_name === formData.full_name && m.parent_name === value);
            // Extract unique doctor objects by ID
            const uniqueDoctors = filtered
                .map(m => m.doctor)
                .filter(doc => doc && doc.id)
                .reduce((acc, doc) => {
                    if (!acc.find(d => d.id === doc.id)) acc.push(doc);
                    return acc;
                }, []);
            setAvailableDoctors(uniqueDoctors);
            setAvailableCities([...new Set(filtered.map(m => m.city))]);
            setAvailableHospitals([...new Set(filtered.map(m => m.hospital))]);

            if (filtered.length === 1 && filtered[0].doctor) {
                setFormData(prev => ({
                    ...prev,
                    supervising_doctor_id: filtered[0].doctor.id,
                    city: filtered[0].city,
                    hospital: filtered[0].hospital
                }));
            } else {
                setFormData(prev => ({
                    ...prev,
                    supervising_doctor_id: '',
                    city: '',
                    hospital: ''
                }));
            }
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        setIsLoading(true);

        try {
            const payload = {
                user: {
                    full_name: formData.full_name
                },
                registered_parent: formData.registered_parent,
                supervising_doctor_id: formData.supervising_doctor_id,  // Send doctor ID instead of name
                city: formData.city,
                hospital: formData.hospital,
                age: formData.age || 0,
                patient_id: formData.patient_id
            };
            await registerPatient(payload);
            alert('Patient registration successful! Please wait for admin approval before you can log in.');
            navigate('/login');
        } catch (err) {
            console.error('Patient registration error:', err);
            console.error('Error response:', err.response);
            console.error('Error data:', err.response?.data);

            const errorData = err.response?.data;
            if (errorData?.patient_id) {
                alert(`You can't register this ID. This ID is in use.`);
                setError('Patient ID is already in use.');
            } else {
                // Better error display: check nested user errors
                const userErrors = errorData?.user;
                let errorMsg = 'Registration failed.';

                if (userErrors) {
                    const firstKey = Object.keys(userErrors)[0];
                    errorMsg = `${firstKey}: ${userErrors[firstKey][0]}`;
                } else if (errorData?.error) {
                    errorMsg = errorData.error;
                } else if (errorData) {
                    // Show any other error fields
                    const firstErrorKey = Object.keys(errorData)[0];
                    if (firstErrorKey) {
                        const errorValue = errorData[firstErrorKey];
                        errorMsg = Array.isArray(errorValue) ? errorValue[0] : errorValue;
                    }
                }

                setError(errorMsg);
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
                        color: '#ff9a9e',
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
                    <h2 className="auth-title">Patient Registration</h2>
                    <p className="auth-subtitle">Join us to start your personalized journey.</p>

                    <form onSubmit={handleSubmit} className="auth-form">
                        <div className="input-group">
                            <label>Name (Registered Child Name)</label>
                            <SearchableDropdown
                                name="full_name"
                                value={formData.full_name}
                                onChange={handleChange}
                                options={[...new Set(metadata.map(m => m.child_name))]}
                                placeholder="Select or type child name..."
                                required
                            />
                        </div>

                        <div className="row">
                            <div className="input-group">
                                <label>Registered Parent</label>
                                <SearchableDropdown
                                    name="registered_parent"
                                    value={formData.registered_parent}
                                    onChange={handleChange}
                                    options={availableParents}
                                    placeholder="Select or type parent name..."
                                    required
                                    disabled={!formData.full_name}
                                />
                            </div>
                            <div className="input-group">
                                <label>Age</label>
                                <input name="age" type="number" placeholder="8" value={formData.age} onChange={handleChange} required />
                            </div>
                        </div>

                        <div className="input-group">
                            <label>Supervising Doctor</label>
                            <SearchableDropdown
                                name="supervising_doctor_id"
                                value={
                                    // Display formatted name if doctor ID is selected
                                    formData.supervising_doctor_id
                                        ? availableDoctors.find(d => d.id === formData.supervising_doctor_id)
                                            ? `${availableDoctors.find(d => d.id === formData.supervising_doctor_id).name} - ${availableDoctors.find(d => d.id === formData.supervising_doctor_id).employee_id}`
                                            : ''
                                        : ''
                                }
                                onChange={(e) => {
                                    // Find the doctor by formatted string and extract ID
                                    const selectedFormatted = e.target.value;
                                    const selectedDoctor = availableDoctors.find(d =>
                                        `${d.name} - ${d.employee_id}` === selectedFormatted
                                    );
                                    if (selectedDoctor) {
                                        setFormData(prev => ({ ...prev, supervising_doctor_id: selectedDoctor.id }));
                                    }
                                }}
                                options={availableDoctors.map(doc => `${doc.name} - ${doc.employee_id}`)}
                                placeholder="Select or type doctor name..."
                                required
                                disabled={!formData.registered_parent}
                            />
                        </div>

                        <div className="row">
                            <div className="input-group">
                                <label>City</label>
                                <SearchableDropdown
                                    name="city"
                                    value={formData.city}
                                    onChange={handleChange}
                                    options={availableCities}
                                    placeholder="Select or type city name..."
                                    required
                                    disabled={!formData.registered_parent}
                                />
                            </div>
                            <div className="input-group">
                                <label>Hospital</label>
                                <select
                                    name="hospital"
                                    value={formData.hospital}
                                    onChange={handleChange}
                                    required
                                    disabled={!formData.registered_parent}
                                >
                                    <option value="">Select Hospital</option>
                                    {availableHospitals.map(hospital => (
                                        <option key={hospital} value={hospital}>{hospital}</option>
                                    ))}
                                </select>
                            </div>
                        </div>

                        <div className="input-group">
                            <label>Patient ID</label>
                            <input name="patient_id" type="text" placeholder="Enter Patient ID" value={formData.patient_id} onChange={handleChange} required />
                        </div>

                        <div className="note-box">
                            <p><strong>Note:</strong> Parents to fill this if patient is below 12 or in too much severity.</p>
                        </div>

                        {error && <div className="error-message">{error}</div>}

                        <button type="submit" className="auth-button" disabled={isLoading}>
                            {isLoading ? 'Processing...' : 'Register as Patient'}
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
                    border: 2px solid #1e293b; /* Sharp black border */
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
                .note-box {
                    background: #f8fafc;
                    border-left: 4px solid #1e293b;
                    padding: 0.75rem;
                    margin: 0.75rem 0;
                    border-radius: 4px;
                    text-align: left;
                }
                .note-box p {
                    margin: 0;
                    font-size: 0.8rem;
                    color: #475569;
                    line-height: 1.4;
                }
            `}} />
        </div>
    );
};

export default RegisterPatient;
