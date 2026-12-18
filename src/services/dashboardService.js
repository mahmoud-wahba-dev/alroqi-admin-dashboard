import { api } from '../utils/api.js';

// Every number and chart series for the home page and the sidebar badges, in
// one call. Dates are Riyadh time; money is a string in SAR.
export const getDashboardStats = () => api.get('/api/admin/dashboard/');
