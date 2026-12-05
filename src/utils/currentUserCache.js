import { getCurrentUser } from "../services/usersService.js";

// The navbar and sidebar both need the account, so they share one request.
let pending = null;

export function loadCurrentUser() {
  if (!pending) {
    const request = getCurrentUser().catch((err) => {
      if (pending === request) pending = null; // allow a later retry
      throw err;
    });
    pending = request;
  }
  return pending;
}

// Called on login and logout, so one account never sees another's details.
export function resetCurrentUser() {
  pending = null;
}
