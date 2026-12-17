import { getToken, getRefreshToken, saveTokens, clearTokens } from './storage.js';
import { isExpired } from './jwt.js';
import { BASE_URL } from '../config/api.js';

const REFRESH_ENDPOINT = '/api/auth/token/refresh/';

const SESSION_EXPIRED_MESSAGE = 'انتهت الجلسة، يرجى تسجيل الدخول مرة أخرى';
const NETWORK_MESSAGE =
  'تعذر الاتصال بالخادم. تحقق من الاتصال بالإنترنت أو حاول مرة أخرى لاحقاً. إذا استمرت المشكلة، تواصل مع مسؤول النظام';

async function send(url, options) {
  try {
    return await fetch(`${BASE_URL}${url}`, options);
  } catch {
    throw new Error(NETWORK_MESSAGE);
  }
}

async function readJson(res) {
  try {
    return await res.json();
  } catch {
    return {}; // empty or non-JSON body
  }
}

// ── Token refresh ─────────────────────────────────────────────
async function requestNewToken() {
  const refresh = getRefreshToken();
  if (!refresh) {
    clearTokens(); // nothing left to renew with: back to the login page
    throw new Error(SESSION_EXPIRED_MESSAGE);
  }

  const res = await send(REFRESH_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept-Language': 'ar' },
    body: JSON.stringify({ refresh }),
  });
  const body = await readJson(res);

  // The user may have logged out while we were waiting. Don't sign them back in.
  if (!getRefreshToken()) throw new Error(SESSION_EXPIRED_MESSAGE);

  if (res.status === 400 || res.status === 401) {
    // Another tab may have replaced the refresh token while we were waiting.
    if (getRefreshToken() !== refresh && getToken()) return getToken();
    clearTokens();
    throw new Error(SESSION_EXPIRED_MESSAGE);
  }
  // Server trouble: keep the tokens so a later request can try again.
  if (!res.ok) throw new Error(`${NETWORK_MESSAGE} (${res.status})`);

  const data = body.data ?? body;
  const access = data.access ?? data.access_token;
  if (!access) throw new Error('استجابة غير متوقعة من خدمة تجديد الرمز');

  // The server may also send a new refresh token; if so, store it too.
  saveTokens({ access_token: access, refresh_token: data.refresh ?? data.refresh_token });
  return access;
}

let refreshInFlight = null;

/**
 * Returns a usable access token. Parallel callers share a single refresh call.
 *
 * @param {string|null} staleToken the token that is expired or was rejected
 */
function refreshAccessToken(staleToken) {
  refreshInFlight ??= (async () => {
    const run = () => {
      // Someone else may already have refreshed it.
      const current = getToken();
      if (current && current !== staleToken && !isExpired(current)) return current;
      return requestNewToken();
    };
    // The lock stops two browser tabs from refreshing at the same time.
    return navigator.locks ? navigator.locks.request('token-refresh', run) : run();
  })().finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

// ── Requests ──────────────────────────────────────────────────
function errorMessage(envelope, status) {
  const first = envelope.errors?.[0];
  if (first?.message) {
    const field = first.field && first.field !== 'non_field_errors' ? `${first.field}: ` : '';
    return `${field}${first.message}`;
  }
  return envelope.message || envelope.detail || `خطأ في الاتصال (${status})`;
}

// `auth: false` is for the login endpoints: no token is sent, and a 401 does not
// start a token refresh.
// A FormData body (file uploads) is sent as multipart: the browser sets the
// Content-Type with its boundary, so it is not set here.
async function request(endpoint, { method = 'GET', body, headers: extra = {}, auth = true } = {}) {
  const multipart = body instanceof FormData;
  const json = body !== undefined && !multipart;
  const call = (token) =>
    send(endpoint, {
      method,
      headers: {
        'Accept-Language': 'ar',
        ...(json ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...extra,
      },
      ...(body !== undefined ? { body: multipart ? body : JSON.stringify(body) } : {}),
    });

  let token = auth ? getToken() : null;
  if (auth && getRefreshToken() && (!token || isExpired(token))) {
    token = await refreshAccessToken(token);
  }

  let res = await call(token);

  if (auth && res.status === 401) {
    // Refresh and retry once. A second 401 is reported as an error below.
    res = await call(await refreshAccessToken(token));
  }

  if (res.status === 204) return null;

  const envelope = await readJson(res);
  if (!res.ok) {
    throw Object.assign(new Error(errorMessage(envelope, res.status)), {
      status: res.status,
      // The same text without a field name
      detail: envelope.errors?.[0]?.message ?? envelope.message,
      // Every { field, message } the server sent, for forms that show them per field
      errors: Array.isArray(envelope.errors) ? envelope.errors : [],
    });
  }

  return envelope.data ?? null;
}

function buildQuery(params = {}) {
  const filtered = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined)
  );
  const qs = new URLSearchParams(filtered).toString();
  return qs ? `?${qs}` : '';
}

const get = (endpoint, params, options) =>
  request(endpoint + (params ? buildQuery(params) : ''), options);

// Loads every page of a list (used by dropdowns). Pages are requested by number
// because the API's `next` URL is absolute and would bypass the dev proxy.
async function getAll(endpoint, params = {}) {
  const items = [];
  let page = 1;
  let totalPages;
  do {
    const data = await get(endpoint, { ...params, page });
    if (Array.isArray(data)) return data; // endpoint is not paginated
    items.push(...(data?.results ?? []));
    totalPages = data?.total_pages ?? 1;
    page += 1;
  } while (page <= totalPages);
  return items;
}

export const api = {
  get,
  getAll,
  post: (endpoint, body, options) => request(endpoint, { ...options, method: 'POST', body }),
  patch: (endpoint, body) => request(endpoint, { method: 'PATCH', body }),
  del: (endpoint) => request(endpoint, { method: 'DELETE' }),
};
