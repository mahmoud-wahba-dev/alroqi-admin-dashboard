import Status from "./Status.jsx";
import { formatDateTime, formatNumber } from "../../utils/format.js";
import { QUOTE_ANSWER } from "../../utils/requestStatus.js";

// A deleted staff account comes back with phone "deleted-…" and an empty name.
function senderName(sentBy) {
  if (!sentBy || sentBy.phone?.startsWith("deleted-")) return "حساب محذوف";
  return sentBy.name || sentBy.phone;
}

function Line({ label, children }) {
  if (!children) return null;
  return (
    <p className="text-sm">
      <span className="text-base-content/70">{label}: </span>
      <bdi>{children}</bdi>
    </p>
  );
}

/** Every quote sent for a request, newest first, with the customer's answer. */
export default function QuoteHistory({ quotes = [] }) {
  if (!quotes.length) return null;

  return (
    <section className="panel" aria-labelledby="quote-history-title">
      <h2 id="quote-history-title" className="panel-title">سجل عروض الأسعار</h2>
      <ol className="divide-y divide-base-200">
        {quotes.map((q, i) => {
          const answer = QUOTE_ANSWER[q.answer];
          return (
            <li key={q.id} className="space-y-1.5 px-5 py-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-lg font-bold tabular-nums">{formatNumber(q.price)} ريال</span>
                <Status tone={answer?.tone}>{answer?.label || q.answer}</Status>
                {i === 0 && <span className="tag">الأحدث</span>}
              </div>
              <Line label="ملاحظات للعميل">{q.notes}</Line>
              <Line label="ملاحظات داخلية">{q.staff_notes}</Line>
              <Line label="رد العميل">{q.answer_note}</Line>
              <p className="text-xs text-base-content/70">
                أرسله <bdi>{senderName(q.sent_by)}</bdi> · <time dateTime={q.created_at}>{formatDateTime(q.created_at)}</time>
                {q.answered_at && (
                  <> · الرد <time dateTime={q.answered_at}>{formatDateTime(q.answered_at)}</time></>
                )}
              </p>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
