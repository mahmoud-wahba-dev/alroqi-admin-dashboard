import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import toast from "react-hot-toast";
import { toastError } from "../utils/toastError.js";
import Status from "../components/ui/Status.jsx";
import { formatDateTime, formatNumber } from "../utils/format.js";
import { REQUEST_STATUS } from "../utils/requestStatus.js";
import { getAdminRequest, sendQuote, updateRequestStatus } from "../services/maintenanceService.js";

const STATUS_LABEL = {
  submitted: "مُرسل", reviewed: "قيد المراجعة", quoted: "في انتظار الموافقة",
  accepted: "تمت الموافقة", rejected: "مرفوض", scheduled: "مجدول",
  in_progress: "جارٍ التنفيذ", completed: "مكتمل", cancelled: "ملغى",
};

// Valid next statuses staff can set (from the collection)
const NEXT_STATUSES = {
  submitted: ["reviewed", "cancelled"],
  reviewed: ["cancelled"],
  accepted: ["scheduled", "in_progress", "cancelled"],
  scheduled: ["in_progress", "cancelled"],
  in_progress: ["completed", "cancelled"],
};

const NEXT_LABEL = {
  reviewed: "تعيين كـ: قيد المراجعة",
  scheduled: "جدولة الزيارة",
  in_progress: "بدء التنفيذ",
  completed: "تعيين كـ: مكتمل",
  cancelled: "إلغاء الطلب",
};

const SLOT_LABEL = { morning: ["صباحي", "9–1"], evening: ["مسائي", "4–8"] };

// `<bdi>` lets English text and phone numbers keep their own direction.
function InfoRow({ label, value, ltr }) {
  if (!value) return null;
  return (
    <div className="grid grid-cols-[8.5rem_1fr] gap-3 border-b border-base-200 px-5 py-3 text-sm last:border-0">
      <dt className="text-base-content/70">{label}</dt>
      <dd className="min-w-0 break-words font-medium"><bdi dir={ltr ? "ltr" : "auto"}>{value}</bdi></dd>
    </div>
  );
}

function Panel({ title, children }) {
  return (
    <div className="panel">
      <h2 className="panel-title">{title}</h2>
      <dl>{children}</dl>
    </div>
  );
}

export default function MaintenanceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [quotePrice, setQuotePrice] = useState("");
  const [quoteNotes, setQuoteNotes] = useState("");
  const [staffNotes, setStaffNotes] = useState("");
  const quoteModalRef = useRef(null);
  const statusModalRef = useRef(null);
  const [nextStatus, setNextStatus] = useState("");

  async function load() {
    setLoading(true);
    try {
      const data = await getAdminRequest(id);
      setRequest(data);
    } catch (err) {
      toastError(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [id]);

  async function handleSendQuote(e) {
    e.preventDefault();
    if (!quotePrice) return;
    setSubmitting(true);
    try {
      const data = await sendQuote(id, {
        quoted_price: quotePrice,
        quote_notes: quoteNotes,
        ...(staffNotes ? { staff_notes: staffNotes } : {}),
      });
      setRequest(data);
      toast.success("تم إرسال عرض السعر");
      quoteModalRef.current?.close();
      setQuotePrice(""); setQuoteNotes(""); setStaffNotes("");
    } catch (err) {
      toastError(err);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleStatusUpdate() {
    if (!nextStatus) return;
    setSubmitting(true);
    try {
      const data = await updateRequestStatus(id, { status: nextStatus });
      setRequest(data);
      toast.success("تم تحديث حالة الطلب");
      statusModalRef.current?.close();
      setNextStatus("");
    } catch (err) {
      toastError(err);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center p-16">
        <span className="loading loading-spinner loading-lg" />
      </div>
    );
  }

  if (!request) return <div className="p-8 text-center text-base-content/40">الطلب غير موجود</div>;

  const canSendQuote = ["submitted", "reviewed", "quoted"].includes(request.status);
  const nextOptions = NEXT_STATUSES[request.status] ?? [];

  return (
    <div className="space-y-5 max-w-4xl">
      {/* Back + header */}
      <div className="flex items-start gap-3 flex-wrap">
        <button onClick={() => navigate("/maintenance")} className="btn btn-ghost btn-sm mt-0.5">
          <ArrowRight size={16} />
          طلبات الصيانة
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-xl font-bold"><bdi>{request.title}</bdi></h1>
            <Status tone={REQUEST_STATUS[request.status]?.tone}>{STATUS_LABEL[request.status] || request.status}</Status>
            {request.priority === "urgent" && (
              <Status tone="danger">عاجل</Status>
            )}
          </div>
          <p className="mt-1 text-sm text-base-content/70"><bdi dir="ltr">{request.reference}</bdi></p>
        </div>
      </div>

      {/* Action buttons */}
      {(canSendQuote || nextOptions.length > 0) && (
        <div className="flex gap-2 flex-wrap">
          {canSendQuote && (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => quoteModalRef.current?.showModal()}
            >
              {request.status === "quoted" ? "تعديل عرض السعر" : "إرسال عرض السعر"}
            </button>
          )}
          {nextOptions.map((s) => (
            <button
              key={s}
              className={`btn btn-sm ${s === "cancelled" ? "btn-error btn-outline" : "btn-outline"}`}
              onClick={() => { setNextStatus(s); statusModalRef.current?.showModal(); }}
            >
              {NEXT_LABEL[s] || s}
            </button>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
        {/* Request info */}
        <Panel title="تفاصيل الطلب">
          <InfoRow label="الوصف" value={request.description} />
          <InfoRow label="الفئة" value={request.category_detail?.name} />
          <InfoRow label="الوحدة" value={request.unit_label} />
          <InfoRow label="وقت الزيارة المفضل" value={SLOT_LABEL[request.preferred_slot] && (
            <>{SLOT_LABEL[request.preferred_slot][0]} (<bdi dir="ltr">{SLOT_LABEL[request.preferred_slot][1]}</bdi>)</>
          )} />
          <InfoRow label="قطع الغيار" value={request.needs_parts ? `نعم — ${request.parts_description || ""}` : "لا"} />
          {request.estimated_cost && <InfoRow label="التكلفة المقدرة" value={`${formatNumber(request.estimated_cost)} ريال`} />}
          <InfoRow label="تاريخ الإنشاء" value={formatDateTime(request.created_at)} />
        </Panel>

        {/* Customer + Quote info */}
        <div className="space-y-5">
          {request.requester && (
            <Panel title="معلومات العميل">
              <InfoRow label="الاسم" value={request.requester.name} />
              <InfoRow label="رقم الجوال" value={request.requester.phone} ltr />
            </Panel>
          )}
          {request.quoted_price && (
            <Panel title="عرض السعر">
              <InfoRow label="السعر" value={`${formatNumber(request.quoted_price)} ريال`} />
              <InfoRow label="ملاحظات للعميل" value={request.quote_notes} />
              <InfoRow label="رد العميل" value={request.response_note} />
            </Panel>
          )}
        </div>
      </div>

      {/* Status history */}
      {request.history?.length > 0 && (
        <div className="panel">
          <h2 className="panel-title">سجل الحالات</h2>
          <ol>
            {request.history.map((h, i) => (
              <li key={i} className="flex flex-wrap items-center gap-3 border-b border-base-200 px-5 py-3 text-sm last:border-0">
                <span className="w-6 tabular-nums text-base-content/70">{i + 1}</span>
                <Status tone={REQUEST_STATUS[h.to_status]?.tone}>{STATUS_LABEL[h.to_status] || h.to_status}</Status>
                <span className="ms-auto text-base-content/70">{formatDateTime(h.created_at)}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {/* Send Quote Modal */}
      <dialog ref={quoteModalRef} className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg mb-4">إرسال عرض السعر</h3>
          <form onSubmit={handleSendQuote} className="space-y-3">
            <fieldset className="fieldset">
              <label className="label">السعر (ريال) *</label>
              <input
                type="number"
                className="input input-bordered w-full"
                placeholder="مثال: 350.00"
                value={quotePrice}
                onChange={(e) => setQuotePrice(e.target.value)}
                required
                min="0"
                step="0.01"
                dir="ltr"
              />
            </fieldset>
            <fieldset className="fieldset">
              <label className="label">ملاحظات للعميل</label>
              <textarea
                className="textarea textarea-bordered w-full"
                rows={3}
                placeholder="تفاصيل السعر للعميل..."
                value={quoteNotes}
                onChange={(e) => setQuoteNotes(e.target.value)}
              />
            </fieldset>
            <fieldset className="fieldset">
              <label className="label">ملاحظات داخلية (للموظفين فقط)</label>
              <textarea
                className="textarea textarea-bordered w-full"
                rows={2}
                placeholder="ملاحظات داخلية..."
                value={staffNotes}
                onChange={(e) => setStaffNotes(e.target.value)}
              />
            </fieldset>
            <div className="modal-action">
              <button type="button" className="btn btn-ghost" onClick={() => quoteModalRef.current?.close()}>إلغاء</button>
              <button type="submit" className="btn btn-primary" disabled={submitting || !quotePrice}>
                {submitting ? <span className="loading loading-spinner loading-sm" /> : "إرسال"}
              </button>
            </div>
          </form>
        </div>
        <form method="dialog" className="modal-backdrop"><button>close</button></form>
      </dialog>

      {/* Status Update Modal */}
      <dialog ref={statusModalRef} className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg mb-3">تحديث الحالة</h3>
          <p className="text-base-content/70">
            سيتم تغيير حالة الطلب إلى:{" "}
            <span className="font-bold">{STATUS_LABEL[nextStatus] || nextStatus}</span>
          </p>
          {nextStatus === "cancelled" && (
            <div className="alert alert-warning mt-3 text-sm">لا يمكن التراجع عن الإلغاء.</div>
          )}
          <div className="modal-action">
            <form method="dialog"><button className="btn btn-ghost">إلغاء</button></form>
            <button
              className={`btn ${nextStatus === "cancelled" ? "btn-error" : "btn-primary"}`}
              onClick={handleStatusUpdate}
              disabled={submitting}
            >
              {submitting ? <span className="loading loading-spinner loading-sm" /> : "تأكيد"}
            </button>
          </div>
        </div>
        <form method="dialog" className="modal-backdrop"><button>close</button></form>
      </dialog>
    </div>
  );
}
