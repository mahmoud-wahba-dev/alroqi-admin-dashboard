import { api } from '../utils/api.js';

// Admin requests
export const getAdminRequests = (params) => api.get('/api/maintenance/admin/requests/', params);
export const getAllAdminRequests = (params) =>
  api.getAll('/api/maintenance/admin/requests/', { page_size: 100, ...params });
export const getAdminRequest = (id) => api.get(`/api/maintenance/admin/requests/${id}/`);
export const sendQuote = (id, data) => api.post(`/api/maintenance/admin/requests/${id}/quote/`, data);
export const updateRequestStatus = (id, data) => api.post(`/api/maintenance/admin/requests/${id}/status/`, data);

// Admin categories
export const getAdminCategories = (params) => api.get('/api/maintenance/admin/categories/', params);
export const getAllAdminCategories = () => api.getAll('/api/maintenance/admin/categories/');
export const getAdminCategory = (id, options) => api.get(`/api/maintenance/admin/categories/${id}/`, null, options);
export const createCategory = (data) => api.post('/api/maintenance/admin/categories/', data);
export const updateCategory = (id, data) => api.patch(`/api/maintenance/admin/categories/${id}/`, data);
export const deleteCategory = (id) => api.del(`/api/maintenance/admin/categories/${id}/`);

// Set (id) or remove (null) the technician; allowed only after the quote.
export const assignTechnician = (id, technician) =>
  api.post(`/api/maintenance/admin/requests/${id}/assign/`, { technician });
