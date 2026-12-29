import DetailsDialog, { DateRows, DetailRow } from "../ui/DetailsDialog.jsx";
import SignedImage from "../ui/SignedImage.jsx";
import Status from "../ui/Status.jsx";
import { getOnboardingSlide } from "../../services/appService.js";

const load = (row) => getOnboardingSlide(row.id);

export default function SlideDetails({ record, onClose }) {
  return (
    <DetailsDialog title="تفاصيل الشريحة" record={record} load={load} onClose={onClose}>
      {(s) => (
        <>
          <DetailRow label="الصورة" value={s.image && (
            <SignedImage src={s.image} alt="صورة الشريحة" className="max-h-72 rounded-box bg-base-200 object-contain"
              fallback="تعذر تحميل الصورة" />
          )} />
          <DetailRow label="العنوان (عربي)" value={s.title_ar} />
          <DetailRow label="العنوان (إنجليزي)" value={s.title} ltr />
          <DetailRow label="النص (عربي)" value={s.subtitle_ar} multiline />
          <DetailRow label="النص (إنجليزي)" value={s.subtitle} ltr multiline />
          <DetailRow label="الترتيب" value={s.order} />
          <DetailRow label="الحالة" value={<Status tone={s.is_active ? "success" : undefined}>{s.is_active ? "ظاهرة" : "مخفية"}</Status>} />
          <DateRows record={s} />
        </>
      )}
    </DetailsDialog>
  );
}
