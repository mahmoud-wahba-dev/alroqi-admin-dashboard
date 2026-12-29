import DetailsDialog, { DateRows, DetailRow } from "../ui/DetailsDialog.jsx";
import Status from "../ui/Status.jsx";
import { getFaqCategory } from "../../services/faqService.js";
import { getAdminCategory } from "../../services/maintenanceService.js";
import { loadLocalized } from "../../utils/localized.js";

const LOAD = {
  maintenance: (row) => loadLocalized((options) => getAdminCategory(row.id, options), ["name"]),
  faq: (row) => loadLocalized((options) => getFaqCategory(row.id, options), ["name"]),
};

/** `kind`: "maintenance" or "faq". Both kinds of category have the same fields. */
export default function CategoryDetails({ kind, record, onClose }) {
  return (
    <DetailsDialog title="تفاصيل الفئة" record={record} load={LOAD[kind]} onClose={onClose}>
      {(c) => (
        <>
          <DetailRow label="الاسم (عربي)" value={c.name_ar || c.name} />
          <DetailRow label="الاسم (إنجليزي)" value={c.name_en} ltr />
          <DetailRow label="المعرف" value={c.slug} ltr />
          <DetailRow label="الترتيب" value={c.sort_order} />
          <DetailRow label="الحالة" value={<Status tone={c.is_active ? "success" : undefined}>{c.is_active ? "مفعّلة" : "مخفية"}</Status>} />
          {c.technicians_count != null && <DetailRow label="الفنيون" value={c.technicians_count} />}
          <DateRows record={c} />
        </>
      )}
    </DetailsDialog>
  );
}
