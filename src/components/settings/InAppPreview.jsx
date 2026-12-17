import { useId } from "react";
import { RefreshCw, Smartphone } from "lucide-react";

/**
 * What the customer app receives right now, read from the same public endpoint
 * the app uses. After a save it shows whether the change reached the app.
 *
 * @param {{ fields: {key: string, label: string}[], values: object|undefined,
 *   loading: boolean, failed: boolean, onRefresh: () => void }} props
 */
export default function InAppPreview({ fields, values, loading, failed, onRefresh }) {
  const titleId = useId();

  let body;
  if (failed) {
    body = <p className="px-5 py-4 text-sm text-base-content/70">تعذر قراءة ما يعرضه التطبيق الآن.</p>;
  } else if (!values) {
    body = <p className="px-5 py-4 text-sm text-base-content/70">{loading ? "جارٍ التحميل…" : "لا توجد بيانات."}</p>;
  } else {
    body = (
      <dl className="px-5 py-1 text-sm">
        {fields.map(({ key, label }) => (
          <div key={key} className="flex items-start justify-between gap-3 border-b border-base-200 py-2.5 last:border-0">
            <dt className="shrink-0 text-base-content/70">{label}</dt>
            <dd className="min-w-0 break-all text-end font-medium">
              {values[key] ? <bdi dir="ltr">{values[key]}</bdi> : <span className="font-normal text-base-content/60">غير مضاف</span>}
            </dd>
          </div>
        ))}
      </dl>
    );
  }

  return (
    <aside className="panel" aria-labelledby={titleId}>
      <div className="flex items-center justify-between gap-2 border-b border-base-200 px-5 py-3">
        <h3 id={titleId} className="flex items-center gap-2 font-semibold">
          <Smartphone size={16} aria-hidden="true" />
          في التطبيق الآن
        </h3>
        <button
          type="button"
          className="btn btn-ghost btn-xs btn-square"
          onClick={onRefresh}
          disabled={loading}
          aria-label="تحديث ما يظهر في التطبيق"
          title="تحديث"
        >
          {loading ? <span className="loading loading-spinner loading-xs" /> : <RefreshCw size={14} aria-hidden="true" />}
        </button>
      </div>
      <div aria-live="polite">{body}</div>
      <p className="border-t border-base-200 px-5 py-2.5 text-xs text-base-content/70">
        هذا ما يستلمه تطبيق العملاء من الخادم الآن.
      </p>
    </aside>
  );
}
