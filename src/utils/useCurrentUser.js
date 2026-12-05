import { useEffect, useState } from "react";
import { loadCurrentUser } from "./currentUserCache.js";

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
