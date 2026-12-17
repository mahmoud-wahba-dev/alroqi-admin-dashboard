import { api } from '../utils/api.js';

// The signed-in account
export const getCurrentUser = () => api.get('/api/auth/me/');
// The signed-in account changes its own name (the phone can't change).
export const updateCurrentUser = (data) => api.patch('/api/auth/me/', data);

export const getUsers =(params) => api.get('/api/auth/admin/users/', params);
export const getUser = (id) => api.get(`/api/auth/admin/users/${id}/`);
export const createUser = (data) => api.post('/api/auth/admin/users/', data);
export const updateUser = (id, data) => api.patch(`/api/auth/admin/users/${id}/`, data);
// Superusers only. Cancels open requests, frees the unit and removes the
// person's details; an account with history is kept without them.
export const deleteUser = (id) => api.del(`/api/auth/admin/users/${id}/`);

// One-time link (24 hours) to set up the authenticator app and password.
// Superusers only. Returns { setup_url, expires_at }.
export const createSetupLink = (id) => api.post(`/api/auth/admin/users/${id}/setup-link/`);
