import DetailsDialog, { DateRows, DetailRow, RelatedRow } from "../ui/DetailsDialog.jsx";
import InfoRow from "../ui/InfoRow.jsx";
import Status from "../ui/Status.jsx";
import { getBuilding, getProject, getUnit } from "../../services/propertiesService.js";
import { getUser } from "../../services/usersService.js";
import { formatDateTime } from "../../utils/format.js";
import { idOf, useRecord } from "../../utils/useRecord.js";

const load = (row) => getUser(row.id);

const nameOf = (r) => r?.name_ar || r?.name || r?.name_en;

// Each record only has the next one's id: user → unit → building → project.
function UnitRows({ user }) {
  const unit = useRecord(getUnit, idOf(user.unit));
  const building = useRecord(getBuilding, idOf(unit.data?.building));
  const project = useRecord(getProject, idOf(building.data?.project));
  if (!user.unit) return <DetailRow label="الوحدة" value="غير مرتبط بوحدة" />;

  const buildingLabel = [nameOf(building.data), building.data?.number && `عمارة ${building.data.number}`]
    .filter(Boolean).join(" · ");
  // A row waits for, or fails with, the records before it.
  const buildingResult = unit.data ? building : unit;
  const projectResult = building.data ? project : buildingResult;
  return (
    <>
      <DetailRow label="ملكية الوحدة" value={user.is_verified
        ? <Status tone="success">مرتبط وموثّق</Status>
        : <Status tone="warning">بانتظار التحقق</Status>} />
      <InfoRow label="تاريخ التحقق" value={user.verified_at && formatDateTime(user.verified_at)} />
      <RelatedRow label="الوحدة" result={unit} value={unit.data?.number} />
      <RelatedRow label="العمارة" result={buildingResult} value={buildingLabel} />
      <RelatedRow label="المشروع" result={projectResult} value={nameOf(project.data)} />
    </>
  );
}

export default function UserDetails({ record, onClose }) {
  return (
    <DetailsDialog title="تفاصيل المستخدم" record={record} load={load} onClose={onClose}>
      {(u) => (
        <>
          <DetailRow label="الاسم" value={u.name} />
          <DetailRow label="رقم الجوال" value={u.phone} ltr />
          <DetailRow label="الدور" value={u.is_superuser ? "مدير النظام" : u.is_staff ? "موظف" : "عميل"} />
          <DetailRow label="الحالة" value={<Status tone={u.is_active ? "success" : "danger"}>{u.is_active ? "نشط" : "معطل"}</Status>} />
          <DetailRow label="الإشعارات" value={u.notifications_enabled == null ? null : u.notifications_enabled ? "مفعّلة" : "متوقفة"} />
          <UnitRows user={u} />
          <DetailRow label="آخر تسجيل دخول" value={u.last_login && formatDateTime(u.last_login)} />
          <DateRows record={u} />
        </>
      )}
    </DetailsDialog>
  );
}
