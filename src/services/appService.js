import { api } from '../utils/api.js';

export const getAppInfo = (options) => api.get('/api/admin/app-info/', null, options);
export const updateAppInfo = (data) => api.patch('/api/admin/app-info/', data);

export const getSupportContact = (options) => api.get('/api/admin/support-contact/', null, options);
export const updateSupportContact = (data) => api.patch('/api/admin/support-contact/', data);

export const getSocialLinks = () => api.get('/api/admin/social-links/');
export const updateSocialLinks = (data) => api.patch('/api/admin/social-links/', data);

export const getLegalPages = () => api.get('/api/admin/legal-pages/');
