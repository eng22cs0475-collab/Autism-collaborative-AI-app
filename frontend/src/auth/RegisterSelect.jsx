import React from 'react';
import { Link } from 'react-router-dom';

const RegisterSelect = () => {
    const roles = [
        { id: 'parent', title: 'Parent', icon: '👨‍👩‍👧‍👦', description: 'Track your child\'s progress and connect with experts.' },
        { id: 'doctor', title: 'Doctor / Therapist', icon: '👨‍⚕️', description: 'Manage patients, track therapy, and provide expert care.' },
        { id: 'patient', title: 'Patient', icon: '🧒', description: 'Access your personalized therapy plan and exercises.' },
    ];

    return (
        <div className="register-select-page">
            <div className="register-container">
                <h2 className="title">Join AI Autism Care</h2>
                <p className="subtitle">Choose your role to get started</p>

                <div className="role-grid">
                    {roles.map(role => (
                        <Link to={`/register/${role.id}`} key={role.id} className="role-card">
                            <div className="role-icon">{role.icon}</div>
                            <h3 className="role-title">{role.title}</h3>
                            <p className="role-description">{role.description}</p>
                            <span className="select-btn">Select {role.title}</span>
                        </Link>
                    ))}
                </div>

                <div className="footer">
                    Already have an account? <Link to="/login">Sign In</Link>
                </div>
            </div>

            <style dangerouslySetInnerHTML={{
                __html: `
                .register-select-page {
                    height: 100vh;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                    background: #cbd5e1; /* Enhanced Slate-Blue background */
                    background-image: 
                        radial-gradient(at 0% 0%, #a5b4fc 0, transparent 50%), 
                        radial-gradient(at 100% 100%, #bfdbfe 0, transparent 50%);
                    font-family: 'Inter', sans-serif;
                    padding: 1rem;
                    overflow: hidden;
                }
                .register-container {
                    max-width: 1100px;
                    width: 100%;
                    text-align: center;
                    display: flex;
                    flex-direction: column;
                    height: auto;
                    max-height: 95vh;
                }
                .title {
                    font-size: 2.2rem;
                    color: #1e293b;
                    margin-bottom: 0.25rem;
                    font-weight: 800;
                }
                .subtitle {
                    color: #475569;
                    margin-bottom: 2rem;
                    font-size: 1rem;
                }
                .role-grid {
                    display: grid;
                    grid-template-columns: repeat(3, 1fr);
                    gap: 1.5rem;
                    margin-bottom: 2rem;
                }
                .role-card {
                    background: white;
                    padding: 1.5rem;
                    border-radius: 16px;
                    text-decoration: none;
                    color: inherit;
                    transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    border: 2px solid transparent;
                }
                .role-card:hover {
                    transform: translateY(-8px);
                    box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1);
                    border-color: #6366f1;
                }
                .role-icon {
                    font-size: 3.5rem;
                    margin-bottom: 1rem;
                }
                .role-title {
                    font-size: 1.25rem;
                    color: #1e293b;
                    margin-bottom: 0.75rem;
                    font-weight: 700;
                }
                .role-description {
                    color: #64748b;
                    margin-bottom: 1.25rem;
                    line-height: 1.4;
                    font-size: 0.9rem;
                }
                .select-btn {
                    padding: 0.6rem 1.25rem;
                    background: #6366f1;
                    color: white;
                    border-radius: 8px;
                    font-weight: 700;
                    margin-top: auto;
                    transition: all 0.2s;
                    font-size: 0.9rem;
                }
                .role-card:hover .select-btn {
                    background: #4f46e5;
                }
                .footer {
                    font-size: 0.95rem;
                    color: #475569;
                }
                .footer a {
                    color: #6366f1;
                    text-decoration: none;
                    font-weight: 700;
                }
            `}} />
        </div>
    );
};

export default RegisterSelect;
