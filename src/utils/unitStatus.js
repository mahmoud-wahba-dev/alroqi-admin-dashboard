// Sale states of a unit: labels and chip tones, shared by the Units page and
// the home page.
export const UNIT_STATUSES = [
  { value: "available", label: "متاحة" },
  { value: "sold", label: "مُباعة" },
  { value: "reserved", label: "محجوزة" },
];

export const UNIT_STATUS_LABEL = Object.fromEntries(UNIT_STATUSES.map((s) => [s.value, s.label]));

export const UNIT_STATUS_TONE = { available: "success", reserved: "warning", sold: "info" };
