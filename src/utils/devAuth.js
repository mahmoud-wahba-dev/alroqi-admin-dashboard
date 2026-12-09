import { getRefreshToken, isLoggedIn, saveTokens } from "./storage.js";
import { BASE_URL } from "../config/api.js";

/**
 * In local DEV only: if there is no usable session cookie yet, seed the refresh
 * token from VITE_DEV_REFRESH_TOKEN and exchange it for an access token so OTP
 * login can be skipped while testing.
 */
export async function ensureDevSession() {
  if (!import.meta.env.DEV) return;
  if (isLoggedIn()) return;

  const refresh = import.meta.env.VITE_DEV_REFRESH_TOKEN;
  if (!refresh) return;

  if (!getRefreshToken()) {
    saveTokens({ refresh_token: refresh });
  }

  try {
    const res = await fetch(`${BASE_URL}/api/auth/token/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept-Language": "ar" },
      body: JSON.stringify({ refresh }),
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) return;
    const data = body.data ?? body;
    const access = data.access ?? data.access_token;
    if (!access) return;
    saveTokens({
      access_token: access,
      refresh_token: data.refresh ?? data.refresh_token ?? refresh,
    });
  } catch {
    // Leave the login page available if refresh fails.
  }
}
