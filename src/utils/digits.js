// Arabic keyboards can type ٠١٢… or ۰۱۲…, while the API expects 012….
export function toLatinDigits(text = "") {
  return text.replace(/[٠-٩۰-۹]/g, (digit) => {
    const code = digit.charCodeAt(0);
    return String(code - (code >= 0x06f0 ? 0x06f0 : 0x0660));
  });
}
