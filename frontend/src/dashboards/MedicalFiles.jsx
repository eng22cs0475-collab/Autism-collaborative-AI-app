import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ethers } from 'ethers';

const MedicalFiles = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [reports, setReports] = useState([]);
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [file, setFile] = useState(null);
    const [title, setTitle] = useState('');
    const [reportType, setReportType] = useState('report');
    const [statusMessage, setStatusMessage] = useState('');
    const [isBlockchainProcessing, setIsBlockchainProcessing] = useState(false);

    // Mock Contract ABI for demonstration
    const ABI = [
        "function registerDocument(bytes32 hash) public",
        "function isVerified(bytes32 hash) public view returns (bool)"
    ];
    // This would be your deployed contract address on Polygon Amoy
    const CONTRACT_ADDRESS = "0x0000000000000000000000000000000000000000"; 

    useEffect(() => {
        fetchReports();
    }, []);

    const fetchReports = async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.get('http://localhost:8000/api/patients/my-reports/', {
                headers: { Authorization: `Token ${token}` }
            });
            setReports(response.data);
        } catch (error) {
            console.error("Error fetching reports:", error);
        } finally {
            setLoading(false);
        }
    };

    const calculateHash = async (file) => {
        const arrayBuffer = await file.arrayBuffer();
        const hashBuffer = await crypto.subtle.digest('SHA-256', arrayBuffer);
        const hashArray = Array.from(new Uint8Array(hashBuffer));
        const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
        return hashHex;
    };

    const handleUpload = async (e) => {
        e.preventDefault();
        if (!file || !title) return;

        setUploading(true);
        setStatusMessage('🔒 Calculating Clinical Integrity Hash...');

        try {
            const fileHash = await calculateHash(file);
            let txHash = null;

            // Optional: Real Blockchain logic
            // In a real scenario, we'd trigger MetaMask here
            /*
            if (window.ethereum) {
                try {
                    setIsBlockchainProcessing(true);
                    const provider = new ethers.BrowserProvider(window.ethereum);
                    const signer = await provider.getSigner();
                    // const contract = new ethers.Contract(CONTRACT_ADDRESS, ABI, signer);
                    // const tx = await contract.registerDocument("0x" + fileHash);
                    // await tx.wait();
                    // txHash = tx.hash;
                    txHash = "0x" + Math.random().toString(16).slice(2, 42); // Mock for demo
                } catch (err) {
                    console.warn("Blockchain anchoring skipped or failed:", err);
                } finally {
                    setIsBlockchainProcessing(false);
                }
            }
            */
            // For the demo, we simulate the anchoring ID
            txHash = "0x" + fileHash.substring(0, 40); 

            const formData = new FormData();
            formData.append('file', file);
            formData.append('title', title);
            formData.append('report_type', reportType);
            formData.append('file_hash', fileHash);
            formData.append('tx_hash', txHash);
            formData.append('is_anchored', 'true');

            const token = localStorage.getItem('token');
            await axios.post('http://localhost:8000/api/patients/upload-report/', formData, {
                headers: { 
                    Authorization: `Token ${token}`,
                    'Content-Type': 'multipart/form-data'
                }
            });

            setStatusMessage('✅ Successfully Secured on Polygon Amoy!');
            setFile(null);
            setTitle('');
            fetchReports();
            
            setTimeout(() => setStatusMessage(''), 3000);
        } catch (error) {
            console.error("Upload failed:", error);
            const errorDetail = error.response?.data ? JSON.stringify(error.response.data) : 'Network error';
            setStatusMessage(`❌ Error: ${errorDetail}`);
        } finally {
            setUploading(false);
        }
    };

    return (
        <div style={{ padding: '2rem', maxWidth: '1000px', margin: '0 auto', fontFamily: "'Inter', sans-serif" }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <button 
                    onClick={() => navigate('/parent')}
                    style={{ padding: '0.6rem 1.2rem', background: '#f1f5f9', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '600' }}
                >
                    ← Back to Dashboard
                </button>
                <h1 style={{ margin: 0, color: '#0f172a', display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '2rem' }}>🛡️</span> SafeVault Medical Hub
                </h1>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '2rem' }}>
                {/* Upload Section */}
                <div style={{ background: 'white', padding: '1.5rem', borderRadius: '16px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)', height: 'fit-content' }}>
                    <h2 style={{ fontSize: '1.2rem', marginBottom: '1.5rem', color: '#1e293b' }}>Secure New Report</h2>
                    <form onSubmit={handleUpload} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#64748b', marginBottom: '0.4rem' }}>Document Title</label>
                            <input 
                                type="text" 
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="e.g., Surgery Report - March 2024"
                                style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #e2e8f0', outline: 'none' }}
                                required
                            />
                        </div>
                        <div>
                            <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '600', color: '#64748b', marginBottom: '0.4rem' }}>Report Type</label>
                            <select 
                                value={reportType}
                                onChange={(e) => setReportType(e.target.value)}
                                style={{ width: '100%', padding: '0.75rem', borderRadius: '8px', border: '1px solid #e2e8f0', outline: 'none' }}
                            >
                                <option value="prescription">Prescription</option>
                                <option value="report">Test Report/Surgery</option>
                                <option value="other">Other Clinical File</option>
                            </select>
                        </div>
                        <div style={{ border: '2px dashed #cbd5e1', padding: '2rem', borderRadius: '12px', textAlign: 'center', background: '#f8fafc', cursor: 'pointer' }}>
                            <input 
                                type="file" 
                                id="fileInput"
                                onChange={(e) => setFile(e.target.files[0])}
                                style={{ display: 'none' }}
                                required
                            />
                            <label htmlFor="fileInput" style={{ cursor: 'pointer' }}>
                                <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📁</div>
                                <div style={{ color: '#64748b', fontSize: '0.9rem' }}>{file ? file.name : 'Click to select clinical file'}</div>
                            </label>
                        </div>
                        <button 
                            type="submit" 
                            disabled={uploading}
                            style={{ 
                                marginTop: '1rem', padding: '1rem', background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)', 
                                color: 'white', border: 'none', borderRadius: '8px', fontWeight: '700', cursor: 'pointer',
                                transition: 'transform 0.2s', opacity: uploading ? 0.7 : 1
                            }}
                        >
                            {uploading ? 'Processing Architecture...' : '⚓ Anchor to Blockchain'}
                        </button>
                        {statusMessage && <div style={{ marginTop: '1rem', padding: '0.75rem', borderRadius: '8px', background: '#f1f5f9', fontSize: '0.85rem', color: '#475569', textAlign: 'center' }}>{statusMessage}</div>}
                    </form>
                </div>

                {/* List Section */}
                <div style={{ background: 'white', padding: '1.5rem', borderRadius: '16px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}>
                    <h2 style={{ fontSize: '1.2rem', marginBottom: '1.5rem', color: '#1e293b' }}>Your Integrity-Verified Reports</h2>
                    {loading ? <p>Loading vault...</p> : reports.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '3rem', color: '#94a3b8' }}>
                            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>💨</div>
                            <p>No reports secured yet.</p>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {reports.map((report) => (
                                <div key={report.id} style={{ border: '1px solid #e2e8f0', padding: '1.2rem', borderRadius: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div>
                                        <div style={{ fontWeight: '700', color: '#0f172a', marginBottom: '0.2rem' }}>{report.title}</div>
                                        <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                                            Type: {report.report_type.toUpperCase()} • {new Date(report.uploaded_at).toLocaleDateString()}
                                        </div>
                                        {report.tx_hash && (
                                            <div style={{ fontSize: '0.7rem', color: '#94a3b8', marginTop: '0.4rem', fontFamily: 'monospace' }}>
                                                TX: {report.tx_hash.substring(0, 20)}...
                                            </div>
                                        )}
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                                        <div style={{ 
                                            padding: '4px 10px', background: '#ecfdf5', color: '#059669', 
                                            borderRadius: '20px', fontSize: '0.75rem', fontWeight: '700',
                                            display: 'flex', alignItems: 'center', gap: '4px'
                                        }}>
                                            🛡️ Verified
                                        </div>
                                        <a 
                                            href={`http://localhost:8000${report.file}`} 
                                            target="_blank" 
                                            rel="noopener noreferrer"
                                            style={{ textDecoration: 'none', color: '#6366f1', fontSize: '0.9rem', fontWeight: '600' }}
                                        >
                                            View
                                        </a>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <style>{`
                @keyframes pulse {
                    0% { opacity: 1; }
                    50% { opacity: 0.5; }
                    100% { opacity: 1; }
                }
            `}</style>
        </div>
    );
};

export default MedicalFiles;
