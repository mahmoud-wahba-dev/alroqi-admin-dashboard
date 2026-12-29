import DetailsDialog, { DateRows, DetailRow } from "../ui/DetailsDialog.jsx";
import { LocationRow } from "../ui/InfoRow.jsx";
import { getBuilding } from "../../services/propertiesService.js";
import { loadLocalized } from "../../utils/localized.js";

const load = (row) => loadLocalized((options) => getBuilding(row.id, options), ["name"]);

export default function BuildingDetails({ record, projectName, onClose }) {
  return (
    <DetailsDialog title="تفاصيل العمارة" record={record} load={load} onClose={onClose}>
      {(b) => (
        <>
          <DetailRow label="رقم العمارة" value={b.number} />
          <DetailRow label="الاسم (عربي)" value={b.name_ar || b.name} />
          <DetailRow label="الاسم (إنجليزي)" value={b.name_en} ltr />
          <DetailRow label="المشروع" value={projectName(b.project)} />
          <DetailRow label="عدد الطوابق" value={b.floors} />
          <LocationRow latitude={b.latitude} longitude={b.longitude} emptyText="لم يُحدد موقع العمارة" />
          <DateRows record={b} />
        </>
      )}
    </DetailsDialog>
  );
}
