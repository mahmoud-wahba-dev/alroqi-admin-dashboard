import DetailsDialog, { DateRows, DetailRow } from "../ui/DetailsDialog.jsx";
import Status from "../ui/Status.jsx";
import { getProject } from "../../services/propertiesService.js";
import { loadLocalized } from "../../utils/localized.js";

const load = (row) =>
  loadLocalized((options) => getProject(row.id, options), ["name", "description", "city", "district"]);

export default function ProjectDetails({ record, onClose }) {
  return (
    <DetailsDialog title="تفاصيل المشروع" record={record} load={load} onClose={onClose}>
      {(p) => (
        <>
          <DetailRow label="الاسم (عربي)" value={p.name_ar || p.name} />
          <DetailRow label="الاسم (إنجليزي)" value={p.name_en} ltr />
          <DetailRow label="الحالة" value={<Status tone={p.is_active ? "success" : undefined}>{p.is_active ? "نشط" : "غير نشط"}</Status>} />
          <DetailRow label="المدينة (عربي)" value={p.city_ar || p.city} />
          <DetailRow label="المدينة (إنجليزي)" value={p.city_en} ltr />
          <DetailRow label="الحي (عربي)" value={p.district_ar || p.district} />
          <DetailRow label="الحي (إنجليزي)" value={p.district_en} ltr />
          <DetailRow label="الموقع" value={p.location} />
          <DetailRow label="الوصف (عربي)" value={p.description_ar || p.description} multiline />
          <DetailRow label="الوصف (إنجليزي)" value={p.description_en} ltr multiline />
          <DateRows record={p} />
        </>
      )}
    </DetailsDialog>
  );
}
