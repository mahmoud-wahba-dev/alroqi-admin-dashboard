import { api } from '../utils/api.js';

// Admin FAQ categories
export const getFaqCategories = (params) => api.get('/api/faq/admin/categories/', params);
export const getAllFaqCategories = () => api.getAll('/api/faq/admin/categories/');
export const getFaqCategory = (id, options) => api.get(`/api/faq/admin/categories/${id}/`, null, options);
export const createFaqCategory = (data) => api.post('/api/faq/admin/categories/', data);
export const updateFaqCategory = (id, data) => api.patch(`/api/faq/admin/categories/${id}/`, data);
export const deleteFaqCategory = (id) => api.del(`/api/faq/admin/categories/${id}/`);

// Admin FAQ questions
export const getFaqQuestions = (params) => api.get('/api/faq/admin/questions/', params);
export const getFaqQuestion = (id, options) => api.get(`/api/faq/admin/questions/${id}/`, null, options);
export const createFaqQuestion = (data) => api.post('/api/faq/admin/questions/', data);
export const updateFaqQuestion = (id, data) => api.patch(`/api/faq/admin/questions/${id}/`, data);
export const deleteFaqQuestion = (id) => api.del(`/api/faq/admin/questions/${id}/`);
