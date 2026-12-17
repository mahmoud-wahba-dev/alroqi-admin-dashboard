import { useEffect, useState } from "react";
import { loadCurrentUser, subscribeCurrentUser } from "./currentUserCache.js";

export function useCurrentUser() {
  const [state, setState] = useState({ user: null, failed: false });

  useEffect(() => {
    let active = true;
    loadCurrentUser().then(
      (user) => active && setState({ user, failed: false }),
      () => active && setState({ user: null, failed: true }),
    );
    // A rename in one menu updates the other one too.
    const unsubscribe = subscribeCurrentUser((user) => active && setState({ user, failed: false }));
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  return state;
}
