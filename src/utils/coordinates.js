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

export const isLink = (text) => /^https?:\/\//i.test(text.trim());

/** Short links hold no coordinates, and the browser may not follow them for us. */
export const isShortMapLink = (text) => /^https?:\/\/(maps\.app\.goo\.gl|goo\.gl)\//i.test(text.trim());

/**
 * Reads the point in a full Google Maps link.
 * @returns {{ latitude: string, longitude: string } | null}
 */
function parseMapLink(text) {
  if (!isLink(text) || !URL.canParse(text.trim())) return null;
  const url = new URL(text.trim());
  // The place's own pin. "@lat,lng" is only the middle of the screen.
  const pin = [...url.href.matchAll(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/g)].at(-1);
  if (pin) return { latitude: pin[1], longitude: pin[2] };

  const inPath = url.pathname.match(/\/maps\/(?:search|place)\/([^/]+)/)?.[1] ?? "";
  const written = ["q", "query", "ll"].map((key) => url.searchParams.get(key)?.replace(/^loc:/, ""));
  for (const value of [inPath.replace(/%2C/gi, ",").replace(/\+|%20/g, " "), ...written]) {
    const pair = parsePair(value);
    if (pair) return pair;
  }
  // In a search or a route, the middle of the screen is not the place.
  if (/\/maps\/(search|dir)\//.test(url.pathname)) return null;
  return parsePair(url.pathname.match(/@(-?[\d.]+,-?[\d.]+)/)?.[1]);
}

/** A valid point from pasted coordinates or a Google Maps link, or null. */
export function parseLocation(text) {
  const values = parsePair(text) ?? parseMapLink(text);
  return values && toPoint(values) ? values : null;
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
