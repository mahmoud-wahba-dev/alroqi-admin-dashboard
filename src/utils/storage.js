// The session is kept in cookies for 6 months. Every save restarts that period.
// A cookie that lasts longer does NOT make a token valid for longer: the server
// decides that (currently 24 hours for access and 30 days for refresh).
//
// These cookies are set from JavaScript, so they can't be HttpOnly.
// Only the backend can set HttpOnly cookies. Safari also removes cookies set
// from JavaScript after about 7 days.

import { isExpired } from './jwt.js';

const ACCESS_KEY = 'access_token';
const REFRESH_KEY = 'refresh_token';
const USER_KEY = 'auth_user';
const SIX_MONTHS_SECONDS = 60 * 60 * 24 * 180;
const CHANGE_EVENT = 'auth:change';

function writeCookie(name, value, maxAge) {
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${maxAge}; Path=/; SameSite=Strict${secure}`;
}

function readCookie(name) {
  const entry = document.cookie.split('; ').find((c) => c.startsWith(`${name}=`));
  return entry ? decodeURIComponent(entry.slice(name.length + 1)) : null;
}

function notify() {
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/**
 * Calls `onChange` when the session may have changed. Cookies send no events,
 * so a logout in another tab is noticed when this tab gets focus again.
 */
export function subscribeAuth(onChange) {
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener('focus', onChange);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener('focus', onChange);
  };
}

function writeTokens({ access_token, refresh_token }) {
  if (access_token) writeCookie(ACCESS_KEY, access_token, SIX_MONTHS_SECONDS);
  if (refresh_token) writeCookie(REFRESH_KEY, refresh_token, SIX_MONTHS_SECONDS);
}

export function saveTokens(tokens) {
  writeTokens(tokens);
  notify();
}

/** Stores a login response: both tokens, plus the other fields as `auth_user`. */
export function saveSession({ access_token, refresh_token, ...user }) {
  writeCookie(USER_KEY, JSON.stringify(user), SIX_MONTHS_SECONDS);
  writeTokens({ access_token, refresh_token });
  notify();
}

/** Updates fields of the stored login response, e.g. the name after a rename. */
export function updateSessionUser(changes) {
  const user = getSessionUser();
  if (user) writeCookie(USER_KEY, JSON.stringify({ ...user, ...changes }), SIX_MONTHS_SECONDS);
}

export function getSessionUser() {
  try {
    return JSON.parse(readCookie(USER_KEY));
  } catch {
    return null;
  }
}

export function getToken() {
  return readCookie(ACCESS_KEY);
}

export function getRefreshToken() {
  return readCookie(REFRESH_KEY);
}

export function clearTokens() {
  writeCookie(ACCESS_KEY, '', 0);
  writeCookie(REFRESH_KEY, '', 0);
  writeCookie(USER_KEY, '', 0);
  notify();
}

export function isLoggedIn() {
  return [getRefreshToken(), getToken()].some((token) => token && !isExpired(token));
}
