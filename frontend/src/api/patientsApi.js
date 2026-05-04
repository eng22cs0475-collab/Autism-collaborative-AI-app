import API from './axios';

export const startEmotionSession = async () => {
    const response = await API.post('/patients/emotion-session/', { action: 'start' });
    return response.data;
};

export const endEmotionSession = async (sessionId) => {
    const response = await API.post('/patients/emotion-session/', { action: 'end', session_id: sessionId });
    return response.data;
};

export const logEmotionAttempt = async (attemptData) => {
    const response = await API.post('/patients/emotion-attempt/', attemptData);
    return response.data;
};
