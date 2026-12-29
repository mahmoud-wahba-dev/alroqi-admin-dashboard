// Labels and colour tones for maintenance request statuses.
export const REQUEST_STATUS = {
  submitted: { label: "مُرسل", tone: "info" },
  reviewed: { label: "قيد المراجعة", tone: "info" },
  quoted: { label: "في انتظار الموافقة", tone: "warning" },
  accepted: { label: "تمت الموافقة", tone: "success" },
  rejected: { label: "مرفوض", tone: "danger" },
  scheduled: { label: "مجدول", tone: "info" },
  in_progress: { label: "جارٍ التنفيذ", tone: "warning" },
  completed: { label: "مكتمل", tone: "success" },
  cancelled: { label: "ملغى" },
};

// The visit time the customer prefers: name and hours.
export const SLOT_LABEL = { morning: ["صباحي", "9–1"], evening: ["مسائي", "4–8"] };

// The customer's answer to one quote in `request.quotes`.
export const QUOTE_ANSWER = {
  pending: { label: "بانتظار رد العميل", tone: "warning" },
  accepted: { label: "مقبول", tone: "success" },
  rejected: { label: "مرفوض", tone: "danger" },
  replaced: { label: "استُبدل بعرض أحدث" },
  cancelled: { label: "أُلغي مع الطلب" },
};

// Statuses where a quote may be sent (first, revised, or after a reject).
export const QUOTE_STATUSES = ["submitted", "reviewed", "quoted", "rejected"];

// Statuses where the technician can be set or changed on its own.
export const ASSIGN_STATUSES = ["quoted", "accepted", "scheduled", "in_progress"];

// Key of the "needs a new quote" tab. The API has no filter for this, so the tab
// loads every `reviewed` request and keeps the matches.
export const NEEDS_QUOTE_TAB = "needs-quote";

/** The customer rejected the latest quote: staff should send a new one. */
export const needsNewQuote = (request) =>
  (request?.status === "reviewed" || request?.status === "rejected") &&
  request?.quotes?.[0]?.answer === "rejected";

/** Arabic name first, English as a fallback. */
export const technicianName = (t) => (t ? t.name_ar || t.name_en || "" : "");
