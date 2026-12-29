import { toLatinDigits } from "./digits.js";

const LIMITS = { latitude: 90, longitude: 180 };

// Arabic digits and decimal mark become Latin ones. Text copied from Arabic
// pages can also carry invisible direction marks.
const clean = (text) =>
  toLatinDigits(String(text ?? "")).replace(/٫/g, ".").replace(/[\u200e\u200f\u061c\u202a-\u202e\u2066-\u2069]/g, "").trim();

/** The number in `text`, or null when it is empty or not a plain number. */
function toNumber(text) {
  const value = clean(text);
  return /^-?\d+(\.\d*)?$/.test(value) ? Number(value) : null;
}

const inRange = (key, number) => number !== null && Math.abs(number) <= LIMITS[key];

/**
 * Reads "24.7136, 46.6753", the way map sites copy a point.
 * @returns {{ latitude: string, longitude: string } | null}
 */
export function parsePair(text) {
  const match = clean(text).match(/^\(?\s*(-?\d+(?:\.\d+)?)\s*[,،;\s]\s*(-?\d+(?:\.\d+)?)\s*\)?$/);
  return match && { latitude: match[1], longitude: match[2] };
}

/** `{ lat, lng }` as numbers, or null unless both values are valid. */
export function toPoint({ latitude, longitude }) {
  const lat = toNumber(latitude);
  const lng = toNumber(longitude);
  return inRange("latitude", lat) && inRange("longitude", lng) ? { lat, lng } : null;
}

/** One message per wrong field; an empty object when the point is valid. */
export function coordinateErrors({ latitude, longitude }) {
  if (!clean(latitude) && !clean(longitude)) {
    return { latitude: "حدد موقع العمارة على الخريطة، أو أدخل الإحداثيات." };
  }
  const errors = {};
  if (!inRange("latitude", toNumber(latitude))) errors.latitude = "أدخل رقماً بين \u200e-90 و 90.";
  if (!inRange("longitude", toNumber(longitude))) errors.longitude = "أدخل رقماً بين \u200e-180 و 180.";
  return errors;
}
