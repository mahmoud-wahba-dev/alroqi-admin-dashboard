import DetailsDialog, { DateRows, DetailRow } from "../ui/DetailsDialog.jsx";
import Status from "../ui/Status.jsx";
import TechnicianAvatar from "../ui/TechnicianAvatar.jsx";
import { getTechnician } from "../../services/techniciansService.js";

const load = (row) => getTechnician(row.id);

export default function TechnicianDetails({ record, categoryName, onClose }) {
  return (
    <DetailsDialog title="تفاصيل الفني" record={record} load={load} onClose={onClose}>
      {(t) => {
        const categories = (t.categories ?? []).map(categoryName).filter(Boolean);
        return (
          <>
            <DetailRow label="الصورة" value={<TechnicianAvatar technician={t} size="5rem" />} />
            <DetailRow label="الاسم (عربي)" value={t.name_ar} />
            <DetailRow label="الاسم (إنجليزي)" value={t.name_en} ltr />
            <DetailRow label="الحالة" value={<Status tone={t.is_active ? "success" : undefined}>{t.is_active ? "نشط" : "غير نشط"}</Status>} />
            <DetailRow label="رقم الجوال" value={t.phone} ltr />
            <DetailRow label="رقم الهوية" value={t.national_id} ltr />
            <DetailRow label="الفئات" value={categories.length > 0 && (
              <span className="flex flex-wrap gap-1">
                {categories.map((name) => <span key={name} className="tag">{name}</span>)}
              </span>
            )} />
            <DetailRow label="طلبات مفتوحة" value={t.open_requests_count} />
            <DateRows record={t} />
          </>
        );
      }}
    </DetailsDialog>
  );
}
