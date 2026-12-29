import { Link } from "react-router-dom";
import DetailsDialog, { DateRows, DetailRow } from "../ui/DetailsDialog.jsx";
import { LocationRow } from "../ui/InfoRow.jsx";
import Status from "../ui/Status.jsx";
import { getAdminRequest } from "../../services/maintenanceService.js";
import { formatNumber } from "../../utils/format.js";
import { REQUEST_STATUS, SLOT_LABEL, needsNewQuote, technicianName } from "../../utils/requestStatus.js";

const load = (row) => getAdminRequest(row.id);

/** A summary. Quotes, photos, history and actions are on the request's page. */
export default function RequestDetails({ record, onClose }) {
  return (
    <DetailsDialog title="تفاصيل الطلب" record={record} load={load} onClose={onClose}
      footer={(r) => <Link to={`/maintenance/${r.id}`} className="btn btn-primary btn-sm">فتح صفحة الطلب</Link>}>
      {(r) => (
        <>
          <DetailRow label="العنوان" value={r.title} />
          <DetailRow label="رقم الطلب" value={r.reference} ltr />
          <DetailRow label="الحالة" value={(
            <span className="flex flex-wrap gap-1.5">
              <Status tone={REQUEST_STATUS[r.status]?.tone}>{REQUEST_STATUS[r.status]?.label || r.status}</Status>
              {needsNewQuote(r) && <Status tone="warning">عرض جديد</Status>}
            </span>
          )} />
          <DetailRow label="الأولوية" value={r.priority === "urgent" ? <Status tone="danger">عاجل</Status> : "عادي"} />
          <DetailRow label="الوصف" value={r.description} multiline />
          <DetailRow label="الفئة" value={r.category_detail?.name} />
          <DetailRow label="الوحدة" value={r.unit_label} />
          <LocationRow latitude={r.latitude} longitude={r.longitude} emptyText="لم يُحدد موقع العمارة" />
          <DetailRow label="وقت الزيارة المفضل" value={SLOT_LABEL[r.preferred_slot] && (
            <>{SLOT_LABEL[r.preferred_slot][0]} (<bdi dir="ltr">{SLOT_LABEL[r.preferred_slot][1]}</bdi>)</>
          )} />
          <DetailRow label="العميل" value={r.requester?.name} />
          <DetailRow label="جوال العميل" value={r.requester?.phone} ltr />
          <DetailRow label="الفني" value={r.technician ? technicianName(r.technician) : "لم يُعيَّن"} />
          <DetailRow label="السعر" value={r.quoted_price && `${formatNumber(r.quoted_price)} ريال`} />
          <DetailRow label="المرفقات" value={r.photos?.length} />
          <DateRows record={r} />
        </>
      )}
    </DetailsDialog>
  );
}
