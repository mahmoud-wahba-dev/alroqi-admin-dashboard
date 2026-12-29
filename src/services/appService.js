import { api } from '../utils/api.js';

// What the customer app reads: app info, support contacts and social links.
// Public, so it is called without the staff token.
export const getPublicAbout = () => api.get('/api/about/', null, { auth: false });

export const getAppInfo = (options) => api.get('/api/admin/app-info/', null, options);
export const updateAppInfo = (data) => api.patch('/api/admin/app-info/', data);

export const getSupportContact = (options) => api.get('/api/admin/support-contact/', null, options);
export const updateSupportContact = (data) => api.patch('/api/admin/support-contact/', data);

export const getSocialLinks = () => api.get('/api/admin/social-links/');
export const updateSocialLinks = (data) => api.patch('/api/admin/social-links/', data);

// Legal pages: one per page_type (terms, privacy, about). The app reads them
// from /api/pages/<page_type>/ and gets a 404 until they exist.
export const getLegalPages = () => api.get('/api/admin/legal-pages/');
export const getLegalPage = (id) => api.get(`/api/admin/legal-pages/${id}/`);
export const createLegalPage = (data) => api.post('/api/admin/legal-pages/', data);
export const updateLegalPage = (id, data) => api.patch(`/api/admin/legal-pages/${id}/`, data);
export const deleteLegalPage = (id) => api.del(`/api/admin/legal-pages/${id}/`);

// Onboarding (splash) slides. `data` is JSON, or FormData when an image is sent.
export const getOnboardingSlides = (params) => api.get('/api/admin/onboarding/', params);
export const getOnboardingSlide = (id) => api.get(`/api/admin/onboarding/${id}/`);
export const createOnboardingSlide = (data) => api.post('/api/admin/onboarding/', data);
export const updateOnboardingSlide = (id, data) => api.patch(`/api/admin/onboarding/${id}/`, data);
export const deleteOnboardingSlide = (id) => api.del(`/api/admin/onboarding/${id}/`);
