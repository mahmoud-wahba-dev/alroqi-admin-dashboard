// src/config/api.js
//
// Single source of truth for the API base URL.
// Change it here and every service file picks it up automatically.
//
// In development the base is empty, so requests go to the Vite dev server,
// which proxies /api to the real backend (see vite.config.js). This is needed
// because the backend does not send CORS headers.
//
// A production build calls the backend directly. That only works if the backend
// allows the dashboard's origin (CORS), or if VITE_API_BASE_URL points to a
// reverse proxy on the same origin.

export const BASE_URL =
  import.meta.env.VITE_API_BASE_URL ??
  (import.meta.env.DEV ? "" : "https://api.alroqi.sa");

// Place search on the map: Photon, a free public service with no key. It asks
// for fair use, so point this at your own Photon server if the traffic grows.
export const PLACE_SEARCH_URL =
  import.meta.env.VITE_PLACE_SEARCH_URL ?? "https://photon.komoot.io/api/";
