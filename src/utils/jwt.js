const EXPIRY_MARGIN_SECONDS = 30;

// True only when the token is a JWT whose `exp` has passed (or is about to).
// If it can't be decoded, the server decides and a 401 triggers the refresh.
export function isExpired(token) {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { exp } = JSON.parse(atob(payload));
    return typeof exp === 'number' && exp - EXPIRY_MARGIN_SECONDS <= Date.now() / 1000;
  } catch {
    return false;
  }
}
