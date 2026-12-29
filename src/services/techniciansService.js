import { api } from '../utils/api.js';

const BASE = '/api/admin/technicians/';

export const getTechnicians = (params) => api.get(BASE, params);
export const getAllTechnicians = (params) => api.getAll(BASE, params);
export const getTechnician = (id) => api.get(`${BASE}${id}/`);
// `data` is JSON, or FormData when a photo is sent
export const createTechnician = (data) => api.post(BASE, data);
export const updateTechnician = (id, data) => api.patch(`${BASE}${id}/`, data);
export const deleteTechnician = (id) => api.del(`${BASE}${id}/`);
