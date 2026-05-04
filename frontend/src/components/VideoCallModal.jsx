import React, { useEffect } from 'react';
import './VideoCallModal.css';

const VideoCallModal = ({ roomName, onClose, userName }) => {
    useEffect(() => {
        // Load Jitsi script
        const script = document.createElement('script');
        script.src = "https://meet.jit.si/external_api.js";
        script.async = true;
        script.onload = () => {
            const domain = "meet.jit.si";
            const options = {
                roomName: roomName || "AutismCare_Emergency_Session",
                width: "100%",
                height: "100%",
                parentNode: document.querySelector('#jitsi-container'),
                userInfo: {
                    displayName: userName || "User"
                },
                interfaceConfigOverwrite: {
                    SHOW_JITSI_WATERMARK: false,
                    SHOW_WATERMARK_FOR_GUESTS: false,
                    TOOLBAR_BUTTONS: [
                        'microphone', 'camera', 'closedcaptions', 'desktop', 'fullscreen',
                        'fodeviceselection', 'hangup', 'profile', 'chat', 'recording',
                        'livestreaming', 'etherpad', 'sharedvideo', 'settings', 'raisehand',
                        'videoquality', 'filmstrip', 'invite', 'feedback', 'stats', 'shortcuts',
                        'tileview', 'videobackgroundblur', 'download', 'help', 'mute-everyone',
                        'security'
                    ],
                }
            };
            const api = new window.JitsiMeetExternalAPI(domain, options);
            
            api.addEventListener('videoConferenceLeft', () => {
                onClose();
            });
        };
        document.body.appendChild(script);

        return () => {
            document.body.removeChild(script);
        };
    }, [roomName, onClose, userName]);

    return (
        <div className="video-call-overlay">
            <div className="video-call-content">
                <div className="video-call-header">
                    <h3>Emergency Clinical Consultation</h3>
                    <button className="close-video" onClick={onClose}>×</button>
                </div>
                <div id="jitsi-container" className="jitsi-container"></div>
            </div>
        </div>
    );
};

export default VideoCallModal;
