import { useEffect, useState } from "react";
import { getCurrentUser } from "../services/usersService.js";

// The navbar and sidebar both need the account, so they share one request.
let pending = null;

function loadCurrentUser() {
  pending ??= getCurrentUser().catch((err) => {
    pending = null; // allow a later retry
    throw err;
  });
  return pending;
}

export function useCurrentUser() {
  const [state, setState] = useState({ user: null, failed: false });

  useEffect(() => {
    let active = true;
    loadCurrentUser().then(
      (user) => active && setState({ user, failed: false }),
      () => active && setState({ user: null, failed: true }),
    );
    return () => {
      active = false;
    };
  }, []);

  return state;
}
