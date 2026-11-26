// Access and refresh tokens are kept in cookies for one week.
// Every save restarts the week. How long each token is actually valid is
// decided by the server.
//
// These cookies are set from JavaScript, so they can't be HttpOnly.
// Only the backend can set HttpOnly cookies.

const ACCESS_KEY = 'access_token';
const REFRESH_KEY = 'refresh_token';
const ONE_WEEK_SECONDS = 60 * 60 * 24 * 7;

function writeCookie(name, value, maxAge) {
  const secure = window.location.protocol === 'https:' ? '; Secure' : '';
  document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${maxAge}; Path=/; SameSite=Strict${secure}`;
}

function readCookie(name) {
  const entry = document.cookie.split('; ').find((c) => c.startsWith(`${name}=`));
  return entry ? decodeURIComponent(entry.slice(name.length + 1)) : null;
}

export function saveTokens({ access_token, refresh_token }) {
  if (access_token) writeCookie(ACCESS_KEY, access_token, ONE_WEEK_SECONDS);
  if (refresh_token) writeCookie(REFRESH_KEY, refresh_token, ONE_WEEK_SECONDS);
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
}

export function isLoggedIn() {
  return Boolean(getToken() || getRefreshToken());
}
