import DetailsDialog, { DateRows, DetailRow, RelatedRow } from "../ui/DetailsDialog.jsx";
import InfoRow from "../ui/InfoRow.jsx";
import Status from "../ui/Status.jsx";
import { getUnit } from "../../services/propertiesService.js";
import { getUser } from "../../services/usersService.js";
import { formatDateTime, formatNumber } from "../../utils/format.js";
import { UNIT_STATUS_LABEL, UNIT_STATUS_TONE, UNIT_TYPE_LABEL } from "../../utils/unitStatus.js";
import { idOf, useRecord } from "../../utils/useRecord.js";

const load = (row) => getUnit(row.id);

function OwnerRows({ unit }) {
  const owner = useRecord(getUser, idOf(unit.owner));
  if (!unit.owner) return <DetailRow label="الملكية" value="غير مرتبطة بمالك" />;
  return (
    <>
      <DetailRow label="الملكية" value={unit.owner_verified_at
        ? <Status tone="success">مرتبط وموثّق</Status>
        : <Status tone="warning">بانتظار التحقق</Status>} />
      <InfoRow label="تاريخ التحقق" value={unit.owner_verified_at && formatDateTime(unit.owner_verified_at)} />
      <RelatedRow label="المالك" result={owner} value={owner.data?.name} />
      <RelatedRow label="جوال المالك" result={owner} value={owner.data?.phone} ltr />
    </>
  );
}

/** `placeOf(unit)` gives the names of the unit's building and project. */
export default function UnitDetails({ record, placeOf, onClose }) {
  return (
    <DetailsDialog title="تفاصيل الوحدة" record={record} load={load} onClose={onClose}>
      {(u) => {
        const place = placeOf(u);
        return (
          <>
            <DetailRow label="رقم الوحدة" value={u.number} />
            <DetailRow label="العمارة" value={place.building} />
            <DetailRow label="المشروع" value={place.project} />
            <DetailRow label="حالة البيع" value={u.status && <Status tone={UNIT_STATUS_TONE[u.status]}>{UNIT_STATUS_LABEL[u.status] || u.status}</Status>} />
            <DetailRow label="النوع" value={UNIT_TYPE_LABEL[u.unit_type] || u.unit_type} />
            <DetailRow label="الطابق" value={u.floor} />
            <DetailRow label="المساحة (م²)" value={formatNumber(u.area)} />
            <DetailRow label="السعر (ريال)" value={formatNumber(u.price)} />
            <DetailRow label="غرف النوم" value={u.bedrooms} />
            <DetailRow label="دورات المياه" value={u.bathrooms} />
            <OwnerRows unit={u} />
            <DateRows record={u} />
          </>
        );
      }}
    </DetailsDialog>
  );
}
