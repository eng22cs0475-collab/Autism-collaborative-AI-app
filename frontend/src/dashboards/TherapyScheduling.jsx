import React, { useState, useEffect } from 'react';
import API from '../api/axios';
import { useAuth } from '../context/AuthContext';

const TherapyScheduling = () => {
    const { user } = useAuth();
    const [slots, setSlots] = useState([]);
    const [appointments, setAppointments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [booking, setBooking] = useState(false);
    const [message, setMessage] = useState('');
    const [showMockModal, setShowMockModal] = useState(false);
    const [mockOrder, setMockOrder] = useState(null);
    const [upiId, setUpiId] = useState('');

    useEffect(() => {
        fetchData();
    }, []);

    const loadRazorpay = () => {
        return new Promise((resolve) => {
            const script = document.createElement('script');
            script.src = 'https://checkout.razorpay.com/v1/checkout.js';
            script.onload = () => resolve(true);
            script.onerror = () => resolve(false);
            document.body.appendChild(script);
        });
    };

    const fetchData = async () => {
        setLoading(true);
        try {
            const [slotsRes, apptsRes] = await Promise.all([
                API.get('/patients/available-slots/'),
                API.get('/patients/appointments/')
            ]);
            setSlots(slotsRes.data);
            setAppointments(apptsRes.data);
        } catch (error) {
            console.error('Error fetching scheduling data:', error);
            setMessage('Failed to load scheduling data.');
        } finally {
            setLoading(false);
        }
    };

    const handleBook = async (slotId) => {
        setBooking(true);
        setMessage('');
        try {
            // 1. Initiate Payment
            const initRes = await API.post('/patients/initiate-payment/', { slot_id: slotId });
            const { order_id, amount, currency, key, is_mock } = initRes.data;

            if (is_mock) {
                setMockOrder(initRes.data);
                setShowMockModal(true);
                setBooking(false);
                return;
            }

            // 2. Real Razorpay Modal (if keys are valid)
            const res = await loadRazorpay();
            if (!res) {
                alert('Razorpay SDK failed to load. Are you online?');
                setBooking(false);
                return;
            }

            const options = {
                key: key,
                amount: amount * 100,
                currency: currency,
                name: 'Autism Collaborative Platform',
                description: 'Therapy Session Booking',
                order_id: order_id,
                handler: async function (response) {
                    try {
                        await API.post('/patients/verify-payment/', {
                            razorpay_order_id: response.razorpay_order_id,
                            razorpay_payment_id: response.razorpay_payment_id,
                            razorpay_signature: response.razorpay_signature
                        });
                        setMessage('Payment successful! Session booked.');
                        fetchData();
                    } catch (err) {
                        setMessage('Payment verification failed.');
                    }
                },
                prefill: { email: '', contact: '' },
                theme: { color: '#3b82f6' }
            };

            const rzp = new window.Razorpay(options);
            rzp.open();
        } catch (error) {
            console.error('Booking error:', error);
            setMessage(error.response?.data?.error || 'Failed to initiate booking.');
        } finally {
            setBooking(false);
        }
    };

    const handleConfirmMockPay = async () => {
        if (!upiId.includes('@')) {
            alert('Please enter a valid UPI ID (e.g. user@bank)');
            return;
        }
        setBooking(true);
        try {
            await API.post('/patients/verify-payment/', {
                razorpay_order_id: mockOrder.order_id,
                razorpay_payment_id: 'pay_mock_' + Math.random().toString(36).substr(2, 9),
                razorpay_signature: 'sig_mock_' + Math.random().toString(36).substr(2, 9)
            });
            setShowMockModal(false);
            setMessage('Success! Mock payment confirmed via simulation.');
            fetchData();
        } catch (error) {
            alert('Simulation error');
        } finally {
            setBooking(false);
        }
    };

    return (
        <div style={{ padding: '2rem', maxWidth: '900px', margin: '0 auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <h2 style={{ color: '#2d3748', fontSize: '1.8rem', fontWeight: 800 }}>Therapy Scheduling</h2>
                <button onClick={fetchData} style={{ background: '#edf2f7', border: 'none', padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}>Refresh</button>
            </div>

            {message && (
                <div style={{ 
                    padding: '1rem', borderRadius: '12px', marginBottom: '1.5rem',
                    backgroundColor: message.includes('success') ? '#f0fff4' : '#fff5f5',
                    color: message.includes('success') ? '#2f855a' : '#c53030',
                    border: `1px solid ${message.includes('success') ? '#c6f6d5' : '#fed7d7'}`,
                    animation: 'slideIn 0.3s ease'
                }}>
                    {message}
                </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '2.5rem' }}>
                {/* Available Slots */}
                <section>
                    <h3 style={{ fontSize: '1.2rem', marginBottom: '1.2rem', color: '#1a202c', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span>📅</span> Available Slots
                    </h3>
                    {loading ? (
                        <div style={{ textAlign: 'center', padding: '3rem' }}>
                            <div className="loading-spinner"></div>
                            <p style={{ marginTop: '1rem', color: '#718096' }}>Checking doctor's availability...</p>
                        </div>
                    ) : slots.length === 0 ? (
                         <div style={{ padding: '3rem', background: 'white', borderRadius: '16px', textAlign: 'center', border: '2px dashed #e2e8f0' }}>
                            <div style={{ fontSize: '3rem', marginBottom: '1rem' }}>⌛</div>
                            <p style={{ color: '#4a5568', fontWeight: 600 }}>No available slots found.</p>
                            <p style={{ color: '#94a3b8', fontSize: '0.9rem' }}>Please check back later or contact your doctor.</p>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                            {slots.map(slot => (
                                <div key={slot.id} style={{ 
                                    background: 'white', padding: '1.2rem', borderRadius: '16px', 
                                    boxShadow: '0 4px 6px rgba(0,0,0,0.05)', display: 'flex', 
                                    justifyContent: 'space-between', alignItems: 'center',
                                    border: '1px solid #f0f0f0',
                                    transition: 'transform 0.2s',
                                    ':hover': { transform: 'scale(1.01)' }
                                }}>
                                    <div>
                                        <div style={{ fontWeight: 800, color: '#1a202c', fontSize: '1.05rem' }}>
                                            {new Date(slot.date).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
                                        </div>
                                        <div style={{ color: '#3b82f6', fontWeight: 600, marginTop: '2px' }}>
                                            {slot.start_time.slice(0, 5)} - {slot.end_time.slice(0, 5)}
                                        </div>
                                        <div style={{ fontSize: '0.85rem', color: '#666', marginTop: '4px', fontWeight: 600 }}>
                                            Fee: ₹{slot.consultation_fee}
                                        </div>
                                    </div>
                                        <button 
                                        onClick={() => handleBook(slot.id)}
                                        disabled={booking}
                                        style={{ 
                                            padding: '0.6rem 1.5rem', borderRadius: '10px', border: 'none',
                                            backgroundColor: '#3b82f6', color: 'white', fontWeight: 700,
                                            cursor: booking ? 'wait' : 'pointer', 
                                            boxShadow: '0 4px 6px rgba(59, 130, 246, 0.2)',
                                            transition: 'all 0.2s',
                                            display: 'flex', flexDirection: 'column', alignItems: 'center'
                                        }}
                                    >
                                        <span style={{ fontSize: '1rem' }}>{booking ? '...' : 'Pay & Book'}</span>
                                        <span style={{ fontSize: '0.65rem', opacity: 0.9 }}>via UPI/Card</span>
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </section>

                {/* My Appointments */}
                <section>
                    <h3 style={{ fontSize: '1.2rem', marginBottom: '1.2rem', color: '#1a202c', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span>🕒</span> My Sessions
                    </h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        {appointments.length === 0 ? (
                            <div style={{ padding: '1.5rem', background: '#f8fafc', borderRadius: '16px', textAlign: 'center', color: '#94a3b8' }}>
                                No upcoming sessions.
                            </div>
                        ) : (
                            appointments.map(appt => (
                                <div key={appt.id} style={{ 
                                    background: 'linear-gradient(135deg, #eff6ff 0%, #e0f2fe 100%)', 
                                    padding: '1.2rem', borderRadius: '16px', 
                                    border: '1px solid #bae6fd',
                                    position: 'relative',
                                    overflow: 'hidden'
                                }}>
                                    <div style={{ position: 'absolute', top: '-10px', right: '-10px', fontSize: '3rem', opacity: 0.1 }}>🗓️</div>
                                    <div style={{ fontWeight: 800, color: '#1e40af' }}>{new Date(appt.date).toLocaleDateString()}</div>
                                    <div style={{ color: '#2563eb', fontWeight: 600 }}>{appt.start_time.slice(0, 5)}</div>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '8px' }}>
                                        <div style={{ 
                                            fontSize: '0.7rem', color: appt.payment_status === 'paid' ? '#059669' : '#d97706', 
                                            fontWeight: 800, textTransform: 'uppercase', background: 'rgba(255,255,255,0.7)',
                                            padding: '2px 6px', borderRadius: '4px'
                                        }}>
                                            {appt.payment_status}
                                        </div>
                                        <div style={{ 
                                            fontSize: '0.75rem', color: '#1d4ed8', 
                                            fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em',
                                            display: 'inline-block', padding: '2px 8px', background: 'rgba(255,255,255,0.5)',
                                            borderRadius: '4px'
                                        }}>
                                            {appt.status}
                                        </div>
                                    </div>
                                </div>
                            ))
                        )}
                    </div>
                </section>
            </div>

            {/* Mock Payment Modal */}
            {showMockModal && (
                <div style={{
                    position: 'fixed', top: 0, left: 0, width: '100%', height: '100%',
                    backgroundColor: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(8px)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
                    animation: 'fadeIn 0.3s ease'
                }}>
                    <div style={{
                        background: 'rgba(255, 255, 255, 0.95)', padding: '2.5rem', borderRadius: '24px',
                        width: '100%', maxWidth: '400px', boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
                        border: '1px solid rgba(255,255,255,0.3)', textAlign: 'center'
                    }}>
                        <div style={{ fontSize: '2.5rem', marginBottom: '1rem' }}>🛡️</div>
                        <h3 style={{ fontSize: '1.4rem', color: '#1a365d', marginBottom: '0.5rem', fontWeight: 800 }}>Secure Checkout</h3>
                        <p style={{ color: '#64748b', fontSize: '0.9rem', marginBottom: '2rem' }}>Payment Simulation for Local Testing</p>
                        
                        <div style={{ 
                            background: '#f8fafc', padding: '1.5rem', borderRadius: '16px', 
                            marginBottom: '2rem', border: '1px solid #e2e8f0' 
                        }}>
                            <div style={{ fontSize: '0.8rem', color: '#94a3b8', fontWeight: 600, textTransform: 'uppercase' }}>Amount to Pay</div>
                            <div style={{ fontSize: '2rem', color: '#1e293b', fontWeight: 900 }}>₹{mockOrder?.amount}</div>
                        </div>

                        <div style={{ textAlign: 'left', marginBottom: '1.5rem' }}>
                            <label style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569', marginBottom: '0.5rem', display: 'block' }}>Enter UPI ID</label>
                            <input 
                                type="text" 
                                placeholder="example@upi"
                                value={upiId}
                                onChange={e => setUpiId(e.target.value)}
                                style={{
                                    width: '100%', padding: '0.8rem 1rem', borderRadius: '12px',
                                    border: '2px solid #e2e8f0', fontSize: '1rem', outline: 'none',
                                    transition: 'border-color 0.2s'
                                }}
                            />
                        </div>

                        <button 
                            onClick={handleConfirmMockPay}
                            disabled={booking}
                            style={{
                                width: '100%', padding: '1rem', borderRadius: '14px', border: 'none',
                                background: 'linear-gradient(135deg, #3b82f6 0%, #2563eb 100%)',
                                color: 'white', fontWeight: 700, fontSize: '1rem', cursor: 'pointer',
                                boxShadow: '0 4px 12px rgba(37, 99, 235, 0.3)', marginBottom: '1rem'
                            }}
                        >
                            {booking ? 'Processing...' : `Pay ₹${mockOrder?.amount}`}
                        </button>

                        <button 
                            onClick={() => setShowMockModal(false)}
                            style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '0.9rem', fontWeight: 600, cursor: 'pointer' }}
                        >
                            Cancel Transaction
                        </button>
                    </div>
                </div>
            )}

            <style>{`
                @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
                @keyframes slideIn {
                    from { transform: translateY(-10px); opacity: 0; }
                    to { transform: translateY(0); opacity: 1; }
                }
                .loading-spinner {
                    width: 30px;
                    height: 30px;
                    border: 3px solid #f3f3f3;
                    border-top: 3px solid #3b82f6;
                    border-radius: 50%;
                    margin: 0 auto;
                    animation: spin 1s linear infinite;
                }
                @keyframes spin {
                    0% { transform: rotate(0deg); }
                    100% { transform: rotate(360deg); }
                }
            `}</style>
        </div>
    );
};

export default TherapyScheduling;
