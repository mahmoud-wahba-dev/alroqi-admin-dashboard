// Read-only view of one record, opened from a table row.
//
//   <DetailsDialog title="تفاصيل المشروع" record={viewing} load={loadProject} onClose={…}>
//     {(p) => <DetailRow label="الموقع" value={p.location} />}
//   </DetailsDialog>
//
// It opens when `record` (the table row) is set and shows the row's data at
// once, then the fresh record from `load(row)`. Define `load` outside the
// component. The views built on it are in components/details/.

import { createContext, useContext, useEffect, useId, useRef, useState } from "react";
import { X } from "lucide-react";
import InfoRow from "./InfoRow.jsx";
import { formatDateTime } from "../../utils/format.js";
import { useRecord } from "../../utils/useRecord.js";

const LoadingContext = createContext(false);

const Placeholder = () => <span className="skeleton inline-block h-3 w-24 align-middle" />;

const isEmpty = (value) => value === null || value === undefined || value === "" || value === false;

/** A row that is always shown: "—" when empty, a placeholder while loading. */
export function DetailRow({ value, ...props }) {
  const loading = useContext(LoadingContext);
  if (isEmpty(value)) return <InfoRow {...props} value={loading ? <Placeholder /> : "—"} />;
  return <InfoRow {...props} value={typeof value === "number" ? String(value) : value} />;
}

/** A row from another record; `result` comes from useRecord. */
export function RelatedRow({ result, value, ...props }) {
  if (result.error) {
    return <InfoRow {...props} ltr={false} value={<span className="font-normal text-(--ink-danger)">تعذر التحميل</span>} />;
  }
  return <DetailRow {...props} value={isEmpty(value) && result.loading ? <Placeholder /> : value} />;
}

/** Created and updated dates, for records that have them. */
export function DateRows({ record }) {
  return (
    <>
      <InfoRow label="تاريخ الإنشاء" value={record.created_at && formatDateTime(record.created_at)} />
      <InfoRow label="آخر تحديث" value={record.updated_at && formatDateTime(record.updated_at)} />
    </>
  );
}

function Details({ record, load, children }) {
  const { data, error, loading, retry } = useRecord(load, record);
  return (
    <LoadingContext value={loading}>
      {loading && <p role="status" className="sr-only">جارٍ التحميل</p>}
      {error && (
        <div role="alert" className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-box bg-base-200 px-4 py-3 text-sm">
          <div>
            <p className="font-semibold text-(--ink-danger)">تعذر تحميل كل التفاصيل. المعروض هو بيانات الجدول فقط.</p>
            <p className="mt-0.5 text-base-content/70">{error.detail ?? error.message}</p>
          </div>
          <button type="button" className="btn btn-sm" onClick={retry}>إعادة المحاولة</button>
        </div>
      )}
      <dl className="rounded-box border border-base-300">{children({ ...record, ...data })}</dl>
    </LoadingContext>
  );
}

export default function DetailsDialog({ title, record, load, onClose, footer, children }) {
  const dialogRef = useRef(null);
  const titleId = useId();

  // The last record stays while the dialog fades out. Each opening gets a new
  // key, so opening the same row again loads it again.
  const [seen, setSeen] = useState(null);
  const [shown, setShown] = useState({ record: null, key: 0 });
  if (record !== seen) {
    setSeen(record);
    if (record) setShown({ record, key: shown.key + 1 });
  }

  useEffect(() => {
    if (record) dialogRef.current?.showModal();
  }, [record]);

  return (
    <dialog ref={dialogRef} className="modal" onClose={onClose} aria-labelledby={titleId}>
      <div className="modal-box flex max-h-[calc(100dvh-2rem)] max-w-xl flex-col p-0">
        <div className="flex items-center justify-between gap-3 border-b border-base-300 px-5 py-3">
          <h3 id={titleId} className="text-lg font-bold">{title}</h3>
          <button type="button" className="row-action" title="إغلاق" aria-label="إغلاق" onClick={() => dialogRef.current?.close()}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="min-h-0 overflow-y-auto p-5">
          {shown.record && (
            <Details key={shown.key} record={shown.record} load={load}>{children}</Details>
          )}
        </div>
        {footer && shown.record && (
          <div className="flex justify-end border-t border-base-300 px-5 py-3">{footer(shown.record)}</div>
        )}
      </div>
      <form method="dialog" className="modal-backdrop"><button tabIndex={-1}>إغلاق</button></form>
    </dialog>
  );
}
