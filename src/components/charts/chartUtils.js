import { useEffect, useRef, useState } from "react";

// Same calendar and digits as utils/format.js.
const LOCALE = "ar-SA-u-ca-gregory-nu-latn";
const monthShort = new Intl.DateTimeFormat(LOCALE, { month: "short" });
const monthLong = new Intl.DateTimeFormat(LOCALE, { month: "long", year: "numeric" });
const weekdayShort = new Intl.DateTimeFormat(LOCALE, { weekday: "short" });
const dayNumber = new Intl.DateTimeFormat(LOCALE, { day: "numeric" });
const dayLong = new Intl.DateTimeFormat(LOCALE, { weekday: "long", day: "numeric", month: "long" });
const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const full = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

// "2026-07" and "2026-12-17" are calendar dates in Riyadh. Built as local
// dates, so no time zone moves them to the day before.
const parseMonth = (value) => {
  const [y, m] = value.split("-").map(Number);
  return new Date(y, m - 1, 1);
};
const parseDay = (value) => {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const monthAxisLabel = (value) => monthShort.format(parseMonth(value));
export const monthFullLabel = (value) => monthLong.format(parseMonth(value));
export const dayAxisLabel = (value) => weekdayShort.format(parseDay(value));
/** The day of the month, for axes too narrow for weekday names. */
export const dayShortLabel = (value) => dayNumber.format(parseDay(value));
export const dayFullLabel = (value) => dayLong.format(parseDay(value));

/**
 * Axis ticks: full numbers when the axis tops out under 10,000, compact (5K,
 * 12K) above. Pass the top tick so every tick on one axis uses the same style.
 */
export const formatTick = (value, top = value) =>
  Math.abs(top) >= 10_000 ? compact.format(value) : full.format(value);

// Rough width of an axis label in the 11px chart font, for collision checks.
const AXIS_CHAR_PX = 6.2;
export const labelWidth = (text) => String(text).length * AXIS_CHAR_PX;

/** 0 and 3–5 evenly spaced round ticks that cover `max`. */
export function niceTicks(max, { count = 4, integer = true } = {}) {
  if (!(max > 0)) return [0, 1];
  const raw = max / count;
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const steps = integer ? [1, 2, 5, 10] : [1, 2, 2.5, 5, 10];
  let step = steps.find((s) => raw / magnitude <= s) * magnitude;
  if (integer) step = Math.max(1, Math.round(step));
  const top = Math.ceil(max / step) * step;
  const ticks = [];
  for (let v = 0; v <= top + step / 2; v += step) ticks.push(Number(v.toFixed(6)));
  return ticks;
}

export const isRtl = () => document.documentElement.dir === "rtl";

/** The rendered width of an element, kept up to date as it resizes. */
export function useElementWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return [ref, width];
}

/**
 * Arrow keys move the highlighted point. In RTL time runs right to left, so
 * the left arrow goes forward in time.
 */
export function stepFromKey(event, rtl) {
  if (event.key === "ArrowLeft") return rtl ? 1 : -1;
  if (event.key === "ArrowRight") return rtl ? -1 : 1;
  if (event.key === "Home") return -Infinity;
  if (event.key === "End") return Infinity;
  return 0;
}
