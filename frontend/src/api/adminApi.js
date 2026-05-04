import axios from './axios';

const adminAPI = {
    getUsers: async () => {
        const response = await axios.get('/admin-panel/users/');
        return response.data;
    },
    approveUser: async (userId, role, action = 'approve') => {
        const response = await axios.post('/admin-panel/users/approve/', {
            user_id: userId,
            role,
            action
        });
        return response.data;
    },
    deleteUser: async (userId, role) => {
        const response = await axios.delete('/admin-panel/users/delete/', {
            data: {
                user_id: userId,
                role
            }
        });
        return response.data;
    }
};

export default adminAPI;
