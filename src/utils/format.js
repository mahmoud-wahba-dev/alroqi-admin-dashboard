// Gregorian dates with the same digits as the rest of the dashboard.
const LOCALE = "ar-SA-u-ca-gregory-nu-latn";

const dateFormat = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "long", year: "numeric" });
const dateTimeFormat = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" });
const numberFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

export const formatDate = (value) => (value ? dateFormat.format(new Date(value)) : "—");

export const formatNumber = (value) =>
  value === null || value === undefined || value === "" ? "—" : numberFormat.format(Number(value));

export const formatDateTime = (value) => (value ? dateTimeFormat.format(new Date(value)) : "—");

// 1, 2, 3… continuing across pages. The API returns 20 records per page.
export const rowNumber = (index, page = 1, pageSize = 20) => (page - 1) * pageSize + index + 1;
