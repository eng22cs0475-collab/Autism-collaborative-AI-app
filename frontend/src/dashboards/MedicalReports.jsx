import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useParams } from 'react-router-dom';
const IntegrityValidator = ({ report }) => {
    const [status, setStatus] = useState('idle'); // idle, verifying, verified, tampered, no_hash
    const [calcHash, setCalcHash] = useState('');

    useEffect(() => {
        // If no hash stored, don't attempt verification
        if (!report.file_hash) {
            setStatus('no_hash');
            return;
        }

        setStatus('verifying');
        const verifyFile = async () => {
            try {
                // 1. Download the file from the server
                const response = await fetch(`http://localhost:8000${report.file}`);
                if (!response.ok) throw new Error('File not accessible');
                const blob = await response.blob();
                
                // 2. Calculate SHA-256 of the downloaded blob
                const buffer = await blob.arrayBuffer();
                const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
                const hashArray = Array.from(new Uint8Array(hashBuffer));
                const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
                
                setCalcHash(hashHex);
                
                // 3. Compare with blockchain-anchored hash
                if (hashHex === report.file_hash) {
                    setStatus('verified');
                } else {
                    setStatus('tampered');
                }
            } catch (err) {
                console.error('Integrity check failed:', err);
                setStatus('error');
            }
        };
        verifyFile();
    }, [report.file, report.file_hash]);

    if (status === 'no_hash') {
        return (
            <div className="mr-verified-badge" style={{ background: '#fffbeb', color: '#92400e', border: '1px solid #fde68a' }}>
                ⏳ Pending Verification
            </div>
        );
    }

    if (status === 'idle' || status === 'verifying') {
        return <div className="mr-verified-badge" style={{ background: '#f8fafc', color: '#64748b', border: '1px solid #e2e8f0' }}>⏳ Verifying Fingerprint...</div>;
    }

    if (status === 'tampered') {
        return (
            <div className="mr-verified-badge" style={{ background: '#fef2f2', color: '#991b1b', border: '1px solid #fecaca' }}>
                🚨 TAMPERED / INVALID
            </div>
        );
    }

    if (status === 'error') {
        return (
            <div className="mr-verified-badge" style={{ background: '#f8fafc', color: '#64748b', border: '1px solid #e2e8f0' }}>
                ⚠️ Could Not Verify
            </div>
        );
    }

    return (
        <div className="mr-verified-badge" title={`Chain Proof: ${report.tx_hash}`}>
            🛡️ Integrity Verified
            <button
                onClick={() => alert(`SafeVault Internal Ledger (Simulation)\n\nTransaction Hash:\n${report.tx_hash}\n\nThis is a tamper-proof cryptographic hash stored locally. It is not on the public Polygon network.`)}
                style={{ 
                    marginLeft: '10px', 
                    fontSize: '0.65rem', 
                    textDecoration: 'underline', 
                    color: 'inherit',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    padding: 0,
                    fontFamily: 'inherit'
                }}
            >
                (View Record)
            </button>
        </div>
    );
};

const MedicalReports = () => {
    const { patientId } = useParams();
    const [reports, setReports] = useState([]);
    const [uploading, setUploading] = useState(false);
    const [title, setTitle] = useState('');
    const [reportType, setReportType] = useState('prescription');
    const [file, setFile] = useState(null);
    const [loading, setLoading] = useState(true);

    const fetchReports = async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.get(`http://localhost:8000/api/patients/${patientId}/medical-reports/`, {
                headers: { Authorization: `Token ${token}` }
            });
            setReports(response.data);
            setLoading(false);
        } catch (error) {
            console.error('Error fetching reports:', error);
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchReports();
    }, [patientId]);

    const handleUpload = async (e) => {
        e.preventDefault();
        if (!file || !title) return alert('Please provide a title and select a file.');

        setUploading(true);
        const formData = new FormData();
        formData.append('title', title);
        formData.append('report_type', reportType);
        formData.append('file', file);
        formData.append('patient', patientId);

        try {
            const token = localStorage.getItem('token');
            await axios.post(`http://localhost:8000/api/patients/${patientId}/medical-reports/`, formData, {
                headers: { 
                    Authorization: `Token ${token}`,
                    'Content-Type': 'multipart/form-data'
                }
            });
            alert('Report uploaded successfully!');
            setTitle('');
            setFile(null);
            setUploading(false);
            fetchReports();
        } catch (error) {
            console.error('Upload failed:', error);
            alert('Upload failed. Please try again.');
            setUploading(false);
        }
    };

    return (
        <div className="mr-container">
            <header className="mr-header">
                <button onClick={() => window.history.back()} className="mr-back-btn">← Back</button>
                <div className="mr-title-area">
                    <h1>Prescriptions & Medical Reports</h1>
                    <p>Secure document vault for patient records</p>
                </div>
            </header>

            <div className="mr-content">
                {/* Upload Section */}
                <div className="mr-upload-card">
                    <h2>📤 Upload New Document</h2>
                    <form onSubmit={handleUpload} className="mr-form">
                        <div className="mr-input-group">
                            <label>Document Title</label>
                            <input 
                                type="text" 
                                placeholder="e.g., Clinical Observation March 2026" 
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                required
                            />
                        </div>
                        <div className="mr-input-group">
                            <label>Report Type</label>
                            <select value={reportType} onChange={(e) => setReportType(e.target.value)}>
                                <option value="prescription">Prescription</option>
                                <option value="report">Test Report</option>
                                <option value="other">Other</option>
                            </select>
                        </div>
                        <div className="mr-input-group">
                            <label>Select File (PDF or Image)</label>
                            <input 
                                type="file" 
                                onChange={(e) => setFile(e.target.files[0])}
                                accept=".pdf,.jpg,.jpeg,.png"
                                required
                            />
                        </div>
                        <button type="submit" disabled={uploading} className="mr-submit-btn">
                            {uploading ? 'Uploading...' : 'Save to Vault'}
                        </button>
                    </form>
                </div>

                {/* List Section */}
                <div className="mr-list-section">
                    <h2 className="mr-section-title">📂 Document History</h2>
                    {loading ? (
                        <p>Loading documents...</p>
                    ) : reports.length === 0 ? (
                        <div className="mr-empty-state">
                            <p>No documents uploaded yet for this patient.</p>
                        </div>
                    ) : (
                        <div className="mr-grid">
                            {reports.map((report) => (
                                <div key={report.id} className="mr-report-card">
                                    <div className="mr-report-icon">
                                        {report.file.endsWith('.pdf') ? '📄' : '🖼️'}
                                    </div>
                                    <div className="mr-report-info">
                                        <h3>{report.title}</h3>
                                        <div className="mr-badge">{report.report_type}</div>
                                        <span className="mr-date">{new Date(report.uploaded_at).toLocaleDateString()}</span>
                                        <IntegrityValidator report={report} />

                                    </div>
                                    <div className="mr-actions">
                                        <a href={`http://localhost:8000${report.file}`} target="_blank" rel="noopener noreferrer" className="mr-view-btn">View</a>
                                        <a href={`http://localhost:8000${report.file}`} download className="mr-dl-btn">Download</a>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>

            <style dangerouslySetInnerHTML={{ __html: `
                .mr-container { padding: 2.5rem; background: #f8fafc; min-height: 100vh; font-family: 'Inter', sans-serif; }
                .mr-header { display: flex; align-items: center; gap: 2rem; margin-bottom: 3rem; }
                .mr-back-btn { padding: 0.6rem 1.2rem; background: #fff; border: 1px solid #e2e8f0; border-radius: 12px; cursor: pointer; font-weight: 700; color: #64748b; transition: all 0.2s; box-shadow: 0 2px 4px rgba(0,0,0,0.04); }
                .mr-back-btn:hover { background: #f8fafc; color: #0f172a; transform: translateX(-2px); }
                
                .mr-title-area h1 { font-size: 2.2rem; font-weight: 900; color: #0f172a; margin: 0; letter-spacing: -0.02em; }
                .mr-title-area p { color: #64748b; margin-top: 0.4rem; font-size: 1.05rem; }

                .mr-content { display: grid; grid-template-columns: 350px 1fr; gap: 3rem; align-items: start; }
                
                .mr-upload-card { background: #fff; padding: 2rem; border-radius: 24px; box-shadow: 0 10px 40px rgba(0,0,0,0.03); border: 1px solid #f1f5f9; }
                .mr-upload-card h2 { font-size: 1.25rem; font-weight: 800; margin-bottom: 2rem; color: #1e293b; }
                
                .mr-form { display: flex; flex-direction: column; gap: 1.5rem; }
                .mr-input-group { display: flex; flex-direction: column; gap: 0.5rem; }
                .mr-input-group label { font-size: 0.85rem; font-weight: 700; color: #64748b; text-transform: uppercase; letter-spacing: 0.05em; }
                .mr-input-group input, .mr-input-group select { padding: 0.8rem; border-radius: 12px; border: 2px solid #f1f5f9; background: #f8fafc; font-weight: 500; transition: all 0.2s; }
                .mr-input-group input:focus { border-color: #6366f1; outline: none; background: #fff; }
                
                .mr-submit-btn { margin-top: 1rem; padding: 1rem; background: #6366f1; color: #fff; border: none; border-radius: 14px; font-weight: 700; cursor: pointer; transition: all 0.2s; box-shadow: 0 10px 15px -3px rgba(99,102,241,0.3); }
                .mr-submit-btn:hover { background: #4f46e5; transform: translateY(-2px); }
                .mr-submit-btn:disabled { background: #94a3b8; cursor: not-allowed; transform: none; }

                .mr-section-title { font-size: 1.5rem; font-weight: 800; margin-bottom: 2rem; color: #1e293b; }
                .mr-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1.5rem; }
                
                .mr-report-card { background: #fff; padding: 1.5rem; border-radius: 20px; border: 1px solid #f1f5f9; transition: all 0.2s; position: relative; overflow: hidden; }
                .mr-report-card:hover { transform: translateY(-4px); box-shadow: 0 12px 24px rgba(0,0,0,0.05); }
                
                .mr-report-icon { font-size: 2.5rem; margin-bottom: 1rem; }
                .mr-report-info h3 { font-size: 1.1rem; font-weight: 700; color: #1e293b; margin: 0 0 0.5rem 0; }
                .mr-badge { display: inline-block; padding: 0.3rem 0.6rem; background: #e0e7ff; color: #4338ca; border-radius: 8px; font-size: 0.7rem; font-weight: 800; text-transform: uppercase; margin-bottom: 0.5rem; }
                .mr-date { display: block; font-size: 0.8rem; color: #94a3b8; font-weight: 600; }
                
                .mr-actions { display: flex; gap: 0.8rem; margin-top: 1.5rem; }
                .mr-view-btn, .mr-dl-btn { flex: 1; text-align: center; padding: 0.6rem; border-radius: 10px; font-size: 0.85rem; font-weight: 700; text-decoration: none; transition: all 0.2s; }
                .mr-view-btn { background: #f1f5f9; color: #475569; }
                .mr-view-btn:hover { background: #e2e8f0; }
                .mr-dl-btn { background: #eff6ff; color: #3b82f6; }
                .mr-dl-btn:hover { background: #dbeafe; }
                
                .mr-verified-badge {
                    display: inline-flex;
                    align-items: center;
                    gap: 5px;
                    margin-top: 0.8rem;
                    padding: 4px 10px;
                    background: #f0fdf4;
                    color: #166534;
                    border: 1px solid #bbf7d0;
                    border-radius: 20px;
                    font-size: 0.75rem;
                    font-weight: 700;
                    box-shadow: 0 4px 10px rgba(74, 222, 128, 0.1);
                }

                .mr-empty-state { text-align: center; padding: 5rem; background: #fff; border-radius: 24px; border: 2px dashed #e2e8f0; color: #94a3b8; }

                @media (max-width: 900px) { .mr-content { grid-template-columns: 1fr; } }
            `}} />
        </div>
    );
};

export default MedicalReports;
