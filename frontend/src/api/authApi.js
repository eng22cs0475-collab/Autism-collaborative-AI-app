import API from './axios';

export const loginUser = async (credentials) => {
    const response = await API.post('/accounts/login/', credentials);
    return response.data;
};

export const registerDoctor = async (data) => {
    const response = await API.post('/accounts/register/doctor/', data);
    return response.data;
};

export const registerParent = async (data) => {
    const response = await API.post('/accounts/register/parent/', data);
    return response.data;
};

export const registerPatient = async (data) => {
    const response = await API.post('/accounts/register/patient/', data);
    return response.data;
};

export const getDoctorMetadata = async () => {
    const response = await API.get('/doctors/doctor-data/');
    return response.data;
};

export const getRegisteredChildren = async () => {
    const response = await API.get('/accounts/registered-children/');
    return response.data;
};

export const resetPassword = async (data) => {
    const response = await API.post('/accounts/reset-password/', data);
    return response.data;
};

export const forgotPatientID = async (data) => {
    const response = await API.post('/accounts/forgot-patient-id/', data);
    return response.data;
};

export const resetPatientID = async (data) => {
    const response = await API.post('/accounts/reset-patient-id/', data);
    return response.data;
};

export const getParentProfile = async () => {
    const response = await API.get('/parents/profile/');
    return response.data;
};

export const updateParentProfile = async (data) => {
    const response = await API.put('/parents/profile/', data, {
        headers: {
            'Content-Type': 'multipart/form-data'
        }
    });
    return response.data;
};
