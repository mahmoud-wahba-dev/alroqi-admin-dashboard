// Labels and chip tones of units: sale states and types.
export const UNIT_STATUSES = [
  { value: "available", label: "متاحة" },
  { value: "sold", label: "مُباعة" },
  { value: "reserved", label: "محجوزة" },
];

export const UNIT_STATUS_LABEL = Object.fromEntries(UNIT_STATUSES.map((s) => [s.value, s.label]));

export const UNIT_STATUS_TONE = { available: "success", reserved: "warning", sold: "info" };

export const UNIT_TYPES = [
  { value: "apartment", label: "شقة" },
  { value: "studio", label: "استوديو" },
  { value: "duplex", label: "دوبلكس" },
  { value: "penthouse", label: "بنتهاوس" },
  { value: "office", label: "مكتب" },
  { value: "shop", label: "محل" },
];

export const UNIT_TYPE_LABEL = Object.fromEntries(UNIT_TYPES.map((t) => [t.value, t.label]));
