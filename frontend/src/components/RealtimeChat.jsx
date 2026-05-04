import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import VideoCallModal from './VideoCallModal';
import './RealtimeChat.css';

const RealtimeChat = ({ patientId, onClose, currentUser }) => {
    const [messages, setMessages] = useState([]);
    const [newMessage, setNewMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const [sending, setSending] = useState(false);
    const [isVideoCallOpen, setIsVideoCallOpen] = useState(false);
    const [isRecording, setIsRecording] = useState(false);
    const [mediaRecorder, setMediaRecorder] = useState(null);
    const messagesEndRef = useRef(null);
    const pollingRef = useRef(null);
    const chunksRef = useRef([]);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    const fetchMessages = async () => {
        try {
            const token = localStorage.getItem('token');
            const response = await axios.get(
                `http://localhost:8000/api/patients/${patientId}/chat/`,
                { headers: { Authorization: `Token ${token}` } }
            );
            setMessages(response.data);
            setLoading(false);
        } catch (error) {
            console.error('Error fetching messages:', error);
        }
    };

    useEffect(() => {
        fetchMessages();
        // Setup smart polling every 3 seconds
        pollingRef.current = setInterval(fetchMessages, 3000);
        return () => clearInterval(pollingRef.current);
    }, [patientId]);

    useEffect(() => {
        scrollToBottom();
    }, [messages]);

    const handleSendMessage = async (e, contentOverride = null) => {
        if (e) e.preventDefault();
        const content = contentOverride || newMessage;
        if (!content.trim() || sending) return;

        setSending(true);
        try {
            const token = localStorage.getItem('token');
            const response = await axios.post(
                `http://localhost:8000/api/patients/${patientId}/chat/`,
                { content: content },
                { headers: { Authorization: `Token ${token}` } }
            );
            setMessages([...messages, response.data]);
            if (!contentOverride) setNewMessage('');
        } catch (error) {
            console.error('Error sending message:', error);
            let errorMsg = 'Failed to send message';
            if (error.response?.data) {
                if (typeof error.response.data === 'string') {
                    errorMsg = error.response.data;
                } else if (error.response.data.error) {
                    errorMsg = error.response.data.error;
                } else {
                    const firstError = Object.values(error.response.data)[0];
                    errorMsg = Array.isArray(firstError) ? firstError[0] : JSON.stringify(firstError);
                }
            }
            alert(`Message Error: ${errorMsg}`);
        } finally {
            setSending(false);
        }
    };

    const startRecording = async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const recorder = new MediaRecorder(stream);
            chunksRef.current = [];
            
            recorder.ondataavailable = (e) => {
                if (e.data.size > 0) chunksRef.current.push(e.data);
            };

            recorder.onstop = async () => {
                const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
                const reader = new FileReader();
                reader.readAsDataURL(blob);
                reader.onloadend = () => {
                    const base64data = reader.result;
                    handleSendMessage(null, `[AUDIO]:${base64data}`);
                };
                stream.getTracks().forEach(track => track.stop());
            };

            recorder.start();
            setMediaRecorder(recorder);
            setIsRecording(true);
        } catch (err) {
            console.error("Mic access denied:", err);
            alert("Could not access microphone. Please check permissions.");
        }
    };

    const stopRecording = () => {
        if (mediaRecorder && mediaRecorder.state !== 'inactive') {
            mediaRecorder.stop();
            setIsRecording(false);
        }
    };

    const formatTime = (timestamp) => {
        const date = new Date(timestamp);
        return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    return (
        <div className="chat-overlay">
            <div className="chat-window">
                <div className="chat-header">
                    <div className="chat-user-info">
                        <div className="chat-avatar">💬</div>
                        <div>
                            <h3>{currentUser?.role === 'doctor' ? 'Clinical Chat Forum' : 'Chat with Doctor'}</h3>
                            <span className="online-status">Secure Session</span>
                        </div>
                    </div>
                    <div className="chat-actions">
                        <button className="action-icon" title="Audio Call">📞</button>
                        <button className="action-icon" onClick={() => setIsVideoCallOpen(true)} title="Video Call">🎥</button>
                        <button className="close-chat" onClick={onClose}>×</button>
                    </div>
                </div>

                <div className="chat-messages">
                    {loading ? (
                        <div className="chat-loading">Loading clinical history...</div>
                    ) : messages.length === 0 ? (
                        <div className="chat-empty">
                            <p>No messages yet. Start the conversation!</p>
                        </div>
                    ) : (
                        messages.map((msg) => (
                            <div 
                                key={msg.id} 
                                className={`message-bubble ${msg.sender === currentUser.id ? 'sent' : 'received'}`}
                            >
                                <div className="message-content">
                                    {msg.content.startsWith('[AUDIO]:') ? (
                                        <audio 
                                            controls 
                                            src={msg.content.replace('[AUDIO]:', '')} 
                                            className="audio-player"
                                        />
                                    ) : (
                                        msg.content
                                    )}
                                </div>
                                <div className="message-time">{formatTime(msg.timestamp)}</div>
                            </div>
                        ))
                    )}
                    <div ref={messagesEndRef} />
                </div>

                <form className="chat-input-area" onSubmit={handleSendMessage}>
                    <button 
                        type="button" 
                        className={`mic-button ${isRecording ? 'recording' : ''}`}
                        onClick={isRecording ? stopRecording : startRecording}
                        title={isRecording ? "Stop Recording" : "Record Voice"}
                    >
                        {isRecording ? '⏹️' : '🎤'}
                    </button>
                    <input
                        type="text"
                        placeholder="Type a clinical note or message..."
                        value={newMessage}
                        onChange={(e) => setNewMessage(e.target.value)}
                    />
                    <button type="submit" disabled={!newMessage.trim() || sending}>
                        {sending ? '...' : '➤'}
                    </button>
                </form>
            </div>

            {isVideoCallOpen && (
                <VideoCallModal 
                    roomName={`AutismCare_ChatSession_${patientId}`}
                    onClose={() => setIsVideoCallOpen(false)}
                    userName={currentUser.full_name || currentUser.username}
                />
            )}
        </div>
    );
};

export default RealtimeChat;
