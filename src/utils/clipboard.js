// Copies text and reports whether it worked. The Clipboard API needs a secure
// page (https or localhost); otherwise the caller should let the user select
// and copy the text by hand.
export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
