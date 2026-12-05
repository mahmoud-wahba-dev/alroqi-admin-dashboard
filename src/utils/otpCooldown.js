// Every SMS costs money and counts against a limit, so the same number can't
// request a new code within a minute, even after going back or reloading.

const KEY = "otp_last_send";
export const RESEND_COOLDOWN = 60; // seconds

function read() {
  try {
    return JSON.parse(sessionStorage.getItem(KEY));
  } catch {
    return null;
  }
}

/**
 * @param {string} phone the number as sent to the server, or as it returned it
 * @returns {{ phone: string, secondsLeft: number } | null} the recent send to
 *   this number, if its cooldown is still running
 */
export function recentSend(phone) {
  const last = read();
  if (!last || (last.phone !== phone && last.typed !== phone)) return null;
  const secondsLeft = Math.ceil(RESEND_COOLDOWN - (Date.now() - last.sentAt) / 1000);
  return secondsLeft > 0 ? { phone: last.phone, secondsLeft } : null;
}

export function rememberSend({ typed, phone }) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify({ typed, phone, sentAt: Date.now() }));
  } catch {
    // storage is blocked: the on-screen countdown still applies
  }
}
