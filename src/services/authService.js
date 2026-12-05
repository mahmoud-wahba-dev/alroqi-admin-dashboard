// OTP login.
//
//   1. requestOTP({ name, phone }) → POST /api/auth/otp/request/
//      Sends a 6-digit SMS and returns { phone } in the server's format.
//      Each SMS costs money and counts against a limit.
//   2. verifyOTP({ phone, code })  → POST /api/auth/otp/verify/
//      Returns the account fields plus access_token and refresh_token.
//   3. signIn(response)            → stores the session (staff only).
//
// Errors carry an Arabic message that can go straight to toast.error().
// Token refresh lives in utils/api.js.

import { api } from "../utils/api.js";
import { saveSession, clearTokens } from "../utils/storage.js";
import { resetCurrentUser } from "../utils/currentUserCache.js";

const PUBLIC = { auth: false };

export const requestOTP = ({ name, phone }) =>
  api.post("/api/auth/otp/request/", { name, phone }, PUBLIC);

export const verifyOTP = ({ phone, code }) =>
  api.post("/api/auth/otp/verify/", { phone, code }, PUBLIC);

// The backend lets any phone number verify, so the dashboard checks the role.
export function signIn(session) {
  if (!session?.access_token || !session?.refresh_token) {
    throw new Error("استجابة غير متوقعة من خدمة تسجيل الدخول");
  }
  if (!session.is_staff) {
    throw Object.assign(new Error("ليس لديك صلاحية الدخول إلى لوحة التحكم"), { status: 403 });
  }
  resetCurrentUser();
  saveSession(session);
}

// The backend has no logout endpoint, so signing out removes the session from
// this browser only.
export function signOut() {
  resetCurrentUser();
  clearTokens();
}
