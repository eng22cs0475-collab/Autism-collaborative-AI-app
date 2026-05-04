import API from './axios';

export const getNextPrompt = async (excludeIds = [], sessionId = null, level = null) => {
    const ids = Array.isArray(excludeIds) ? excludeIds : [];
    let url = '/speech-therapy/prompt/next/?';
    if (ids.length > 0) url += `exclude_ids=${ids.join(',')}&`;
    if (sessionId) url += `session_id=${sessionId}&`;
    if (level) url += `level=${level}&`;

    const response = await API.get(url);
    return response.data;
};

export const skipPrompt = async (promptId, sessionId) => {
    const response = await API.post(`/speech-therapy/prompt/${promptId}/skip/`, {
        session_id: sessionId
    });
    return response.data;
};

export const startTherapySession = async () => {
    // Backend now handles patient assignment via request.user.patient_profile
    const response = await API.post('/speech-therapy/session/', {});
    return response.data;
};

export const endTherapySession = async (sessionId) => {
    const response = await API.post(`/speech-therapy/session/${sessionId}/end/`);
    return response.data;
};

export const analyzeSpeechAttempt = async (sessionId, promptId, audioBlob) => {
    const formData = new FormData();
    formData.append('session_id', sessionId);
    formData.append('prompt_id', promptId);
    formData.append('audio', audioBlob, 'attempt.wav');

    const response = await API.post('/speech-therapy/attempt/analyze/', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
};

export const getProgress = async () => {
    const response = await API.get('/speech-therapy/progress/');
    return response.data;
};

export const getGrammarAnalysis = async (promptId) => {
    const response = await API.get(`/speech-therapy/prompt/${promptId}/grammar-analysis/`);
    return response.data;
};

export const getSessionHistory = async () => {
    const response = await API.get('/speech-therapy/session/');
    return response.data;
};

export const getPatientMemory = async () => {
    const response = await API.get('/speech-therapy/session/memory/');
    return response.data;
};
