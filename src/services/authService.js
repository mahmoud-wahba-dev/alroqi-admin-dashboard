// Staff login: phone + password + a 6-digit code from an authenticator app.
// No SMS is sent. All paths are under /api/auth/admin/.
//
//   adminLogin({ phone, password, code })   → POST login/
//   startSetup(token)                       → POST setup/          → { otpauth_uri, secret }
//   confirmSetup({ token, password, code }) → POST setup/confirm/  → same data as the login
//   signIn(response)                        → stores the session (staff only)
//
// A setup token comes from a one-time link (/setup#token=…) that a superuser
// creates on the Users page. Login and setup both return the account fields
// plus access_token and refresh_token.
//
// Errors carry the server's message (err.detail) and every { field, message }
// it sent (err.errors). Token refresh lives in utils/api.js.

import { api } from "../utils/api.js";
import { saveSession, clearTokens } from "../utils/storage.js";
import { resetCurrentUser } from "../utils/currentUserCache.js";
import { resetDashboardStats } from "../utils/dashboardStatsCache.js";

const PUBLIC = { auth: false };
const BASE = "/api/auth/admin";

export const adminLogin = ({ phone, password, code }) =>
  api.post(`${BASE}/login/`, { phone, password, code }, PUBLIC);

export const startSetup = (token) => api.post(`${BASE}/setup/`, { token }, PUBLIC);

export const confirmSetup = ({ token, password, code }) =>
  api.post(`${BASE}/setup/confirm/`, { token, password, code }, PUBLIC);

// The dashboard is for staff only, so it checks the role as well.
export function signIn(session) {
  if (!session?.access_token || !session?.refresh_token) {
    throw new Error("استجابة غير متوقعة من خدمة تسجيل الدخول");
  }
  if (!session.is_staff) {
    throw Object.assign(new Error("ليس لديك صلاحية الدخول إلى لوحة التحكم"), { status: 403 });
  }
  resetCurrentUser();
  resetDashboardStats();
  saveSession(session);
}

// The backend has no logout endpoint, so signing out removes the session from
// this browser only.
export function signOut() {
  resetCurrentUser();
  resetDashboardStats();
  clearTokens();
}
