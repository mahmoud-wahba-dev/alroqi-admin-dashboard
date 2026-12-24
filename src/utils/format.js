import { PAGE_SIZE } from "../components/ui/Pagination.jsx";

// Gregorian dates with the same digits as the rest of the dashboard.
const LOCALE = "ar-SA-u-ca-gregory-nu-latn";

const dateTimeFormat = new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit" });
const numberFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });

export const formatNumber = (value) =>
  value === null || value === undefined || value === "" ? "—" : numberFormat.format(Number(value));

export const formatDateTime = (value) => (value ? dateTimeFormat.format(new Date(value)) : "—");

// 1, 2, 3… continuing across pages.
export const rowNumber = (index, page = 1, pageSize = PAGE_SIZE) => (page - 1) * pageSize + index + 1;
