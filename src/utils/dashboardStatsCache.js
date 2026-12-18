import { useEffect, useState } from "react";
import { getDashboardStats } from "../services/dashboardService.js";

// The sidebar badges and the home page read the same stats, so they share one
// request. Coming back to the tab refreshes them, at most once a minute.
const REFRESH_AFTER_MS = 60_000;

let pending = null;
let inFlight = false;
let loadedAt = 0;
let state = { stats: null, error: null, loading: true };
const listeners = new Set();

function publish(next) {
  state = next;
  listeners.forEach((listener) => listener(state));
}

export function loadDashboardStats({ force = false } = {}) {
  if (pending && !force) return pending;
  if (!state.stats) publish({ stats: null, error: null, loading: true });
  inFlight = true;
  const request = getDashboardStats()
    .then((stats) => {
      if (pending === request) {
        loadedAt = Date.now();
        publish({ stats, error: null, loading: false });
      }
      return stats;
    })
    .catch((error) => {
      if (pending === request) {
        pending = null; // allow a later retry
        // A failed refresh keeps the last numbers on screen.
        publish({ stats: state.stats, error, loading: false });
      }
      throw error;
    })
    .finally(() => {
      if (pending === request || pending === null) inFlight = false;
    });
  pending = request;
  return request;
}

// Called on login and logout, so one account never sees another's numbers.
export function resetDashboardStats() {
  pending = null;
  inFlight = false;
  loadedAt = 0;
  publish({ stats: null, error: null, loading: true });
}

function refreshIfStale() {
  if (inFlight || Date.now() - loadedAt < REFRESH_AFTER_MS) return;
  loadDashboardStats({ force: true }).catch(() => {});
}

/** `{ stats, error, loading, retry }`, shared by every caller. */
export function useDashboardStats() {
  const [current, setCurrent] = useState(state);

  useEffect(() => {
    listeners.add(setCurrent);
    // Also catches a result that arrived between this render and the subscription.
    const sync = () => setCurrent(state);
    loadDashboardStats().then(sync, sync);
    window.addEventListener("focus", refreshIfStale);
    return () => {
      listeners.delete(setCurrent);
      window.removeEventListener("focus", refreshIfStale);
    };
  }, []);

  return { ...current, retry: () => loadDashboardStats({ force: true }).catch(() => {}) };
}
