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
