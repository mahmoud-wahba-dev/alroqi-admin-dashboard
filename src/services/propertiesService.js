import { api } from '../utils/api.js';

// Projects
export const getProjects = (params) => api.get('/api/projects/', params);
export const getAllProjects = () => api.getAll('/api/projects/');
export const getProject = (id, options) => api.get(`/api/projects/${id}/`, null, options);
export const createProject = (data) => api.post('/api/projects/', data);
export const updateProject = (id, data) => api.patch(`/api/projects/${id}/`, data);
export const deleteProject = (id) => api.del(`/api/projects/${id}/`);

// Buildings
export const getBuildings = (params) => api.get('/api/buildings/', params);
export const getAllBuildings = () => api.getAll('/api/buildings/');
export const getBuilding = (id, options) => api.get(`/api/buildings/${id}/`, null, options);
export const createBuilding = (data) => api.post('/api/buildings/', data);
export const updateBuilding = (id, data) => api.patch(`/api/buildings/${id}/`, data);
export const deleteBuilding = (id) => api.del(`/api/buildings/${id}/`);

// Units
export const getUnits = (params) => api.get('/api/units/', params);
export const getUnit = (id) => api.get(`/api/units/${id}/`);
export const createUnit = (data) => api.post('/api/units/', data);
export const updateUnit = (id, data) => api.patch(`/api/units/${id}/`, data);
export const deleteUnit = (id) => api.del(`/api/units/${id}/`);
export const verifyOwnership = (id) => api.post(`/api/units/${id}/verify-ownership/`, {});
export const rejectOwnership = (id) => api.post(`/api/units/${id}/reject-ownership/`, {});
