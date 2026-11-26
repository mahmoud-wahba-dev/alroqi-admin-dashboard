import { api } from '../utils/api.js';

// The signed-in account
export const getCurrentUser = () => api.get('/api/auth/me/');

export const getUsers =(params) => api.get('/api/auth/admin/users/', params);
export const getUser = (id) => api.get(`/api/auth/admin/users/${id}/`);
export const createUser = (data) => api.post('/api/auth/admin/users/', data);
export const updateUser = (id, data) => api.patch(`/api/auth/admin/users/${id}/`, data);
