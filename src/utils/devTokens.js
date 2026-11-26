// Development only, while login and OTP are skipped.
//
// Copies the tokens from .env.local into cookies:
//   VITE_DEV_ACCESS_TOKEN=...
//   VITE_DEV_REFRESH_TOKEN=...
//
// Everything sits behind import.meta.env.DEV, so the tokens never end up in a
// production build. Delete this file once the real login flow is connected.

import { saveTokens, getRefreshToken } from './storage.js';

const SEED_MARK_KEY = 'dev_token_seed';

// Fingerprint used to notice that .env.local changed, without storing a token.
function fingerprint(text) {
  let hash = 5381;
  for (let i = 0; i < text.length; i++) hash = ((hash * 33) ^ text.charCodeAt(i)) >>> 0;
  return String(hash);
}

export function seedDevTokens() {
  // Remove tokens left behind by the old localStorage version.
  localStorage.removeItem('access_token');
  localStorage.removeItem('refresh_token');

  if (import.meta.env.DEV) {
    const access = import.meta.env.VITE_DEV_ACCESS_TOKEN?.trim();
    const refresh = import.meta.env.VITE_DEV_REFRESH_TOKEN?.trim();
    if (!refresh) return;

    const mark = fingerprint(`${access ?? ''}.${refresh}`);
    const envChanged = localStorage.getItem(SEED_MARK_KEY) !== mark;

    // Leave existing cookies alone: they may hold a newer, refreshed token.
    if (envChanged || !getRefreshToken()) {
      saveTokens({ access_token: access, refresh_token: refresh });
      localStorage.setItem(SEED_MARK_KEY, mark);
    }
  }
}
