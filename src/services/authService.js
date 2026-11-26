// src/services/authService.js
//
// Real API calls for the OTP auth flow.
//
// FLOW:
//   1. requestOTP({ name, phone })  → POST /api/auth/otp/request/
//      Server sends an SMS with a 6-digit code.
//   2. verifyOTP({ phone, code })   → POST /api/auth/otp/verify/
//      Server validates the code and returns a token.
//
// ERROR HANDLING:
//   Both functions throw an Error whose .message is an Arabic string
//   ready to pass straight to toast.error(). The page never needs to
//   know the HTTP status codes.

import { BASE_URL } from "../config/api.js";

// ── Shared fetch helper ────────────────────────────────────────
// Sends a JSON POST, throws if the status is not 2xx.
async function post(endpoint, body) {
  const res = await fetch(`${BASE_URL}${endpoint}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  // Try to read JSON even on error (the server usually sends a message)
  let data = {};
  try {
    data = await res.json();
  } catch {
    // response body was empty or not JSON — that's fine
  }

  if (!res.ok) {
    // Try common error field names from Django REST Framework and others
    const msg =
      data.detail ||      // DRF default
      data.message ||     // custom
      data.error ||       // custom
      data.non_field_errors?.[0] ||  // DRF serializer
      `خطأ في الاتصال (${res.status})`;

    throw new Error(msg);
  }

  return data;
}

// ── Step 1: request OTP ───────────────────────────────────────
/**
 * Sends a POST to /api/auth/otp/request/ with { name, phone }.
 * Server sends an SMS to the given phone number.
 *
 * @param {{ name: string, phone: string }} params
 * @throws {Error} Arabic message on failure
 */
export async function requestOTP({ name, phone }) {
  return post("/api/auth/otp/request/", { name, phone });
}

// ── Step 2: verify OTP ────────────────────────────────────────
/**
 * Sends a POST to /api/auth/otp/verify/ with { phone, code }.
 * Returns the server response which should contain a token.
 *
 * @param {{ phone: string, code: string }} params
 * @returns {Promise<object>} server response (token, user, etc.)
 * @throws {Error} Arabic message on failure
 *
 * NOTE: Once you share the response format, update saveTokens()
 * in utils/storage.js to extract the right keys.
 */
export async function verifyOTP({ phone, code }) {
  return post("/api/auth/otp/verify/", { phone, code });
}
