import React from 'react';
import { Link } from 'react-router-dom';

const LandingPage = () => {
    return (
        <div className="landing-page">
            <nav className="navbar">
                <div className="logo">Smart Assistive Platform for Autism: AI-Based Therapy, Monitoring, and Collaborative Care</div>
                <div className="nav-links">
                    <Link to="/login" className="nav-link">Login</Link>
                    <Link to="/register" className="nav-btn">Get Started</Link>
                </div>
            </nav>

            <header className="hero">
                <div className="hero-content">
                    <h1>Personalized Care for Every Unique Journey</h1>
                    <p>
                        A comprehensive platform designed to support children with autism,
                        connecting parents, doctors, and patients with advanced tracking and therapy tools.
                    </p>
                    <div className="hero-btns">
                        <Link to="/register" className="primary-btn">Join Now</Link>
                        <Link to="/login" className="secondary-btn">Sign In</Link>
                    </div>
                </div>
                <div className="hero-visual">
                    {/* Placeholder for a nice illustration or image */}
                    <div className="abstract-shape"></div>
                </div>
            </header>

            <style dangerouslySetInnerHTML={{
                __html: `
                .landing-page {
                    font-family: 'Inter', sans-serif;
                    color: #2d3748;
                    min-height: 100vh;
                    background: #fff;
                }
                .navbar {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    padding: 1rem 5%;
                    background: white;
                    box-shadow: 0 2px 4px rgba(0,0,0,0.05);
                    gap: 2rem;
                }
                .logo {
                    font-size: 1.2rem;
                    font-weight: 800;
                    color: #667eea;
                    line-height: 1.2;
                    flex: 1;
                }
                .nav-links {
                    display: flex;
                    align-items: center;
                    gap: 1.5rem;
                    flex-shrink: 0;
                }
                .nav-link {
                    text-decoration: none;
                    color: #4a5568;
                    font-weight: 600;
                    transition: color 0.2s;
                }
                .nav-link:hover { color: #667eea; }
                .nav-btn {
                    padding: 0.75rem 1.5rem;
                    background: #667eea;
                    color: white;
                    text-decoration: none;
                    border-radius: 6px;
                    font-weight: 600;
                    transition: background 0.2s;
                    display: inline-block;
                    white-space: nowrap;
                    text-align: center;
                }
                .nav-btn:hover { background: #5a67d8; }

                .hero {
                    display: flex;
                    align-items: center;
                    padding: 5rem 10%;
                    gap: 4rem;
                    min-height: 80vh;
                }
                .hero-content { flex: 1; }
                .hero-content h1 {
                    font-size: 3.5rem;
                    line-height: 1.1;
                    margin-bottom: 1.5rem;
                    color: #1a202c;
                    font-weight: 800;
                }
                .hero-content p {
                    font-size: 1.25rem;
                    color: #718096;
                    line-height: 1.6;
                    margin-bottom: 2.5rem;
                }
                .hero-btns { display: flex; gap: 1rem; }
                .primary-btn {
                    padding: 1rem 2rem;
                    background: #667eea;
                    color: white;
                    text-decoration: none;
                    border-radius: 10px;
                    font-size: 1.1rem;
                    font-weight: 700;
                    transition: all 0.2s;
                }
                .primary-btn:hover { transform: translateY(-2px); box-shadow: 0 4px 12px rgba(102, 126, 234, 0.4); }
                .secondary-btn {
                    padding: 1rem 2rem;
                    border: 2px solid #667eea;
                    color: #667eea;
                    text-decoration: none;
                    border-radius: 10px;
                    font-size: 1.1rem;
                    font-weight: 700;
                    transition: all 0.2s;
                }
                .secondary-btn:hover { background: #f7fafc; }

                .hero-visual {
                    flex: 1;
                    display: flex;
                    justify-content: center;
                    align-items: center;
                }
                .abstract-shape {
                    width: 400px;
                    height: 400px;
                    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
                    border-radius: 30% 70% 70% 30% / 30% 30% 70% 70%;
                    animation: morph 8s ease-in-out infinite;
                }

                @keyframes morph {
                    0% { border-radius: 30% 70% 70% 30% / 30% 30% 70% 70%; }
                    50% { border-radius: 70% 30% 30% 70% / 70% 70% 30% 30%; }
                    100% { border-radius: 30% 70% 70% 30% / 30% 30% 70% 70%; }
                }

                @media (max-width: 968px) {
                    .hero { flex-direction: column; text-align: center; padding-top: 2rem; }
                    .hero-content h1 { font-size: 2.5rem; }
                    .hero-btns { justify-content: center; }
                    .abstract-shape { width: 300px; height: 300px; }
                }
            `}} />
        </div>
    );
};

export default LandingPage;
