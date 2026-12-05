// Login is for Saudi mobiles only. The user types the 9 digits after the
// country code (5XXXXXXXX), and the code is added when the number is sent.

import { toLatinDigits } from "./digits.js";

export const COUNTRY_CODE = "+966";
export const LOCAL_LENGTH = 9;

/**
 * Turns anything typed, pasted or autofilled into the local part of the number.
 * "+966 50 123 4567", "00966501234567" and "0501234567" all become "501234567".
 */
export function toLocalPhone(input = "") {
  return toLatinDigits(input)
    .replace(/\D/g, "")
    .replace(/^(00)?966/, "")
    .replace(/^0+/, "")
    .slice(0, LOCAL_LENGTH);
}

/** The number in the format the API uses: +9665XXXXXXXX */
export const toFullPhone = (local) => `${COUNTRY_CODE}${local}`;

/** "+966501234567" → "+966 50 123 4567". Other formats are shown unchanged. */
export function formatPhone(phone) {
  return phone.replace(/^\+966(\d{2})(\d{3})(\d{4})$/, "+966 $1 $2 $3");
}
