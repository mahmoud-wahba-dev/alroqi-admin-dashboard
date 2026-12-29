import DetailsDialog, { DateRows, DetailRow } from "../ui/DetailsDialog.jsx";
import Status from "../ui/Status.jsx";
import { getFaqQuestion } from "../../services/faqService.js";
import { loadLocalized } from "../../utils/localized.js";

const load = (row) => loadLocalized((options) => getFaqQuestion(row.id, options), ["question", "answer"]);

export default function QuestionDetails({ record, categoryName, onClose }) {
  return (
    <DetailsDialog title="تفاصيل السؤال" record={record} load={load} onClose={onClose}>
      {(q) => (
        <>
          <DetailRow label="السؤال (عربي)" value={q.question_ar || q.question} multiline />
          <DetailRow label="الإجابة (عربي)" value={q.answer_ar || q.answer} multiline />
          <DetailRow label="السؤال (إنجليزي)" value={q.question_en} ltr multiline />
          <DetailRow label="الإجابة (إنجليزي)" value={q.answer_en} ltr multiline />
          <DetailRow label="الفئة" value={categoryName(q.category)} />
          <DetailRow label="الترتيب" value={q.sort_order} />
          <DetailRow label="الحالة" value={<Status tone={q.is_active ? "success" : undefined}>{q.is_active ? "نشط" : "مخفي"}</Status>} />
          <DateRows record={q} />
        </>
      )}
    </DetailsDialog>
  );
}
