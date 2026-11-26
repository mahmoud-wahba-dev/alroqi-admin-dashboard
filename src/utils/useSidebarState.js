// Remembers whether the sidebar is expanded.
//
// Only the desktop choice is saved. On small screens the sidebar is an overlay,
// so it always starts closed and using it doesn't change the saved choice.

import { useEffect, useState } from "react";

const STORAGE_KEY = "sidebar_expanded";
const DESKTOP_QUERY = "(min-width: 1024px)"; // Tailwind's `lg`, as in lg:drawer-open

const isDesktop = () => window.matchMedia(DESKTOP_QUERY).matches;

// localStorage can throw (for example when the browser blocks site data).
function readPreference() {
  try {
    return localStorage.getItem(STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

function savePreference(expanded) {
  try {
    localStorage.setItem(STORAGE_KEY, String(expanded));
  } catch {
    // The sidebar still works; the choice just isn't remembered.
  }
}

export function useSidebarState() {
  // Read before the first render, so the sidebar doesn't jump after loading.
  const [open, setOpen] = useState(() => isDesktop() && readPreference());

  // Resizing between small and large screens applies the right state again.
  useEffect(() => {
    const query = window.matchMedia(DESKTOP_QUERY);
    const sync = () => setOpen(query.matches && readPreference());
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  function changeOpen(next) {
    setOpen(next);
    if (isDesktop()) savePreference(next);
  }

  return [open, changeOpen];
}
