import { useEffect, useRef, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowRight, MapPin, TriangleAlert } from "lucide-react";
import toast from "react-hot-toast";
import { toastError } from "../utils/toastError.js";
import Status from "../components/ui/Status.jsx";
import StatusTimeline from "../components/ui/StatusTimeline.jsx";
import QuoteHistory from "../components/ui/QuoteHistory.jsx";
import AssignmentHistory from "../components/ui/AssignmentHistory.jsx";
import TechnicianAvatar from "../components/ui/TechnicianAvatar.jsx";
import TechnicianPicker from "../components/ui/TechnicianPicker.jsx";
import Attachments from "../components/ui/Attachments.jsx";
import { formatDateTime, formatNumber } from "../utils/format.js";
import {
  REQUEST_STATUS, QUOTE_STATUSES, ASSIGN_STATUSES, needsNewQuote, technicianName,
} from "../utils/requestStatus.js";
import {
  getAdminRequest, sendQuote, updateRequestStatus, assignTechnician,
} from "../services/maintenanceService.js";

const statusLabel = (s) => REQUEST_STATUS[s]?.label || s;

// Valid next statuses staff can set. `quoted` is reached only through the quote
// endpoint; `accepted` and `rejected` are the customer's actions.
const NEXT_STATUSES = {
  submitted: ["reviewed", "cancelled"],
  reviewed: ["cancelled"],
  quoted: ["cancelled"],
  rejected: ["reviewed", "cancelled"],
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

// The request carries its category as an id, with the name in `category_detail`.
const categoryIdOf = (r) =>
  (typeof r?.category === "string" ? r.category : r?.category?.id) ?? r?.category_detail?.id ?? "";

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

// The unit's location, set by the owner in the app. Opens in the maps app or site.
function LocationRow({ latitude, longitude }) {
  const hasLocation = latitude != null && longitude != null && latitude !== "" && longitude !== "";
  return (
    <div className="grid grid-cols-[8.5rem_1fr] gap-3 border-b border-base-200 px-5 py-3 text-sm last:border-0">
      <dt className="text-base-content/70">الموقع</dt>
      <dd className="min-w-0 break-words font-medium">
        {hasLocation ? (
          <span className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <bdi dir="ltr" className="tabular-nums">{latitude}, {longitude}</bdi>
            <a
              href={`https://www.google.com/maps?q=${encodeURIComponent(`${latitude},${longitude}`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="link link-primary inline-flex items-center gap-1 whitespace-nowrap"
            >
              <MapPin size={14} aria-hidden="true" />
              فتح في الخرائط
              <span className="sr-only">(يفتح في نافذة جديدة)</span>
            </a>
          </span>
        ) : (
          <span className="font-normal text-base-content/70">لم يحدد العميل موقع الوحدة بعد</span>
        )}
      </dd>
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

function Spinner() {
  return <span className="loading loading-spinner loading-sm" />;
}

export default function MaintenanceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [request, setRequest] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [quotePrice, setQuotePrice] = useState("");
  const [quoteNotes, setQuoteNotes] = useState("");
  const [staffNotes, setStaffNotes] = useState("");
  const [quoteTech, setQuoteTech] = useState("");
  const [assignOpen, setAssignOpen] = useState(false);
  const [assignTech, setAssignTech] = useState("");
  const [nextStatus, setNextStatus] = useState("");
  const quoteModalRef = useRef(null);
  const statusModalRef = useRef(null);
  const assignModalRef = useRef(null);
  const removeModalRef = useRef(null);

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

  const currentTechId = request?.technician?.id ?? "";

  // Starts from the latest quote, so a revision or a new quote after a reject
  // only needs the changes.
  function openQuote() {
    const latest = request.quotes?.[0];
    setQuotePrice(latest?.price ?? request.quoted_price ?? "");
    setQuoteNotes(latest?.notes ?? request.quote_notes ?? "");
    setStaffNotes(latest?.staff_notes ?? request.staff_notes ?? "");
    setQuoteTech(currentTechId);
    setQuoteOpen(true);
    quoteModalRef.current?.showModal();
  }

  async function handleSendQuote(e) {
    e.preventDefault();
    if (quotePrice === "") return;
    setSubmitting(true);
    try {
      const data = await sendQuote(id, {
        quoted_price: quotePrice,
        // Always sent: left out, the server would keep the old notes.
        quote_notes: quoteNotes,
        staff_notes: staffNotes,
        // Sent only when changed: left out, the current technician stays.
        ...(quoteTech !== currentTechId ? { technician: quoteTech || null } : {}),
      });
      setRequest(data);
      toast.success("تم إرسال عرض السعر إلى العميل");
      quoteModalRef.current?.close();
    } catch (err) {
      toastError(err);
    } finally {
      setSubmitting(false);
    }
  }

  function openAssign() {
    setAssignTech(currentTechId);
    setAssignOpen(true);
    assignModalRef.current?.showModal();
  }

  async function saveTechnician(technician, modalRef) {
    setSubmitting(true);
    try {
      const data = await assignTechnician(id, technician);
      setRequest(data);
      toast.success(technician ? "تم تعيين الفني" : "تمت إزالة الفني من الطلب");
      modalRef.current?.close();
    } catch (err) {
      toastError(err);
    } finally {
      setSubmitting(false);
    }
  }

  function handleAssign(e) {
    e.preventDefault();
    if (!assignTech || assignTech === currentTechId) {
      assignModalRef.current?.close();
      return;
    }
    saveTechnician(assignTech, assignModalRef);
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

  const canSendQuote = QUOTE_STATUSES.includes(request.status);
  const canAssign = ASSIGN_STATUSES.includes(request.status);
  const nextOptions = NEXT_STATUSES[request.status] ?? [];
  const rejectedQuote = needsNewQuote(request) ? request.quotes[0] : null;
  const technician = request.technician;
  const categoryId = categoryIdOf(request);

  return (
    <div className="space-y-5 max-w-screen-lg mx-auto">
      {/* Back + header */}
      <div className="flex items-start gap-3 flex-wrap">
        <button onClick={() => navigate("/maintenance")} className="btn btn-ghost btn-sm mt-0.5">
          <ArrowRight size={16} />
          طلبات الصيانة
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-xl font-bold"><bdi>{request.title}</bdi></h1>
            <Status tone={REQUEST_STATUS[request.status]?.tone}>{statusLabel(request.status)}</Status>
            {request.priority === "urgent" && <Status tone="danger">عاجل</Status>}
            {rejectedQuote && <Status tone="warning">يحتاج عرض سعر جديد</Status>}
          </div>
          <p className="mt-1 text-sm text-base-content/70"><bdi dir="ltr">{request.reference}</bdi></p>
          {request.can_cancel && (
            <p className="mt-1 text-xs text-base-content/70">يمكن للعميل إلغاء هذا الطلب من التطبيق.</p>
          )}
        </div>
      </div>

      {/* The customer rejected the last quote */}
      {rejectedQuote && (
        <div role="status" className="alert alert-warning text-sm">
          <TriangleAlert size={18} aria-hidden="true" />
          <div>
            <p className="font-semibold">رفض العميل عرض السعر ({formatNumber(rejectedQuote.price)} ريال).</p>
            {rejectedQuote.answer_note && <p>السبب: <bdi>{rejectedQuote.answer_note}</bdi></p>}
          </div>
        </div>
      )}

      {/* Action buttons */}
      {(canSendQuote || nextOptions.length > 0) && (
        <div className="flex gap-2 flex-wrap">
          {canSendQuote && (
            <button className="btn btn-primary btn-sm" onClick={openQuote}>
              {request.status === "quoted" ? "تعديل عرض السعر" : rejectedQuote ? "إرسال عرض سعر جديد" : "إرسال عرض السعر"}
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
          <LocationRow latitude={request.latitude} longitude={request.longitude} />
          <InfoRow label="وقت الزيارة المفضل" value={SLOT_LABEL[request.preferred_slot] && (
            <>{SLOT_LABEL[request.preferred_slot][0]} (<bdi dir="ltr">{SLOT_LABEL[request.preferred_slot][1]}</bdi>)</>
          )} />
          <InfoRow label="قطع الغيار" value={request.needs_parts ? `نعم — ${request.parts_description || ""}` : "لا"} />
          {request.estimated_cost && <InfoRow label="التكلفة المقدرة" value={`${formatNumber(request.estimated_cost)} ريال`} />}
          <InfoRow label="تاريخ الإنشاء" value={formatDateTime(request.created_at)} />
        </Panel>

        {/* Customer, current quote, technician */}
        <div className="space-y-5">
          {request.requester && (
            <Panel title="معلومات العميل">
              <InfoRow label="الاسم" value={request.requester.name} />
              <InfoRow label="رقم الجوال" value={request.requester.phone} ltr />
            </Panel>
          )}
          {request.quoted_price && (
            <Panel title="عرض السعر الحالي">
              <InfoRow label="السعر" value={`${formatNumber(request.quoted_price)} ريال`} />
              <InfoRow label="ملاحظات للعميل" value={request.quote_notes} />
              <InfoRow label="رد العميل" value={request.response_note} />
            </Panel>
          )}

          <section className="panel" aria-labelledby="technician-title">
            <h2 id="technician-title" className="panel-title">الفني</h2>
            <div className="flex flex-wrap items-center gap-3 px-5 py-4">
              {technician ? (
                <>
                  <TechnicianAvatar technician={technician} size="3rem" />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{technicianName(technician)}</p>
                    {technician.name_en && <p className="text-xs text-base-content/70"><bdi dir="ltr">{technician.name_en}</bdi></p>}
                    {technician.phone && <p className="text-sm"><bdi dir="ltr">{technician.phone}</bdi></p>}
                  </div>
                </>
              ) : (
                <p className="flex-1 text-sm text-base-content/70">
                  لم يتم تعيين فني{canAssign || canSendQuote ? "." : " لهذا الطلب."}
                </p>
              )}
              {canAssign && (
                <div className="flex gap-2">
                  <button className="btn btn-sm btn-outline whitespace-nowrap" onClick={openAssign}>
                    {technician ? "تغيير الفني" : "تعيين فني"}
                  </button>
                  {technician && (
                    <button className="btn btn-sm btn-ghost text-error whitespace-nowrap" onClick={() => removeModalRef.current?.showModal()}>
                      إزالة
                    </button>
                  )}
                </div>
              )}
            </div>
            {!canAssign && canSendQuote && (
              <p className="border-t border-base-200 px-5 py-2.5 text-xs text-base-content/70">
                يمكن اختيار الفني مع عرض السعر، أو تعيينه بعد إرسال العرض.
              </p>
            )}
          </section>
        </div>
      </div>

      <Attachments items={request.photos} />

      <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
        <QuoteHistory quotes={request.quotes} />
        <AssignmentHistory assignments={request.assignments} />
      </div>

      <StatusTimeline history={request.history} />

      {/* Send Quote Modal */}
      <dialog ref={quoteModalRef} className="modal" onClose={() => setQuoteOpen(false)}>
        <div className="modal-box max-w-lg">
          <h3 className="font-bold text-lg mb-4">
            {request.status === "quoted" ? "تعديل عرض السعر" : "إرسال عرض السعر"}
          </h3>
          {rejectedQuote && (
            <p className="mb-3 rounded-box bg-base-200 px-3 py-2 text-sm">
              العرض المرفوض: <strong>{formatNumber(rejectedQuote.price)} ريال</strong>
              {rejectedQuote.answer_note && <> · السبب: <bdi>{rejectedQuote.answer_note}</bdi></>}
            </p>
          )}
          <form onSubmit={handleSendQuote} className="space-y-3">
            <fieldset className="fieldset">
              <label className="label" htmlFor="quote-price">السعر (ريال) *</label>
              <input
                id="quote-price"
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
              <label className="label" htmlFor="quote-notes">ملاحظات للعميل</label>
              <textarea
                id="quote-notes"
                className="textarea textarea-bordered w-full"
                rows={3}
                placeholder="تفاصيل السعر للعميل..."
                value={quoteNotes}
                onChange={(e) => setQuoteNotes(e.target.value)}
              />
            </fieldset>
            <fieldset className="fieldset">
              <label className="label" htmlFor="quote-staff-notes">ملاحظات داخلية (للموظفين فقط)</label>
              <textarea
                id="quote-staff-notes"
                className="textarea textarea-bordered w-full"
                rows={2}
                placeholder="ملاحظات داخلية..."
                value={staffNotes}
                onChange={(e) => setStaffNotes(e.target.value)}
              />
            </fieldset>
            <TechnicianPicker
              active={quoteOpen}
              categoryId={categoryId}
              current={technician}
              value={quoteTech}
              onChange={setQuoteTech}
              allowNone
            />
            <div className="modal-action">
              <button type="button" className="btn btn-ghost" onClick={() => quoteModalRef.current?.close()}>إلغاء</button>
              <button type="submit" className="btn btn-primary" disabled={submitting || quotePrice === ""}>
                {submitting ? <Spinner /> : "إرسال"}
              </button>
            </div>
          </form>
        </div>
        <form method="dialog" className="modal-backdrop"><button>close</button></form>
      </dialog>

      {/* Assign Technician Modal */}
      <dialog ref={assignModalRef} className="modal" onClose={() => setAssignOpen(false)}>
        <div className="modal-box max-w-lg">
          <h3 className="font-bold text-lg mb-1">{technician ? "تغيير الفني" : "تعيين فني"}</h3>
          <p className="mb-4 text-sm text-base-content/70">لا يصل العميل إشعار عند تعيين الفني أو تغييره.</p>
          <form onSubmit={handleAssign} className="space-y-3">
            <TechnicianPicker
              active={assignOpen}
              categoryId={categoryId}
              current={technician}
              value={assignTech}
              onChange={setAssignTech}
            />
            <div className="modal-action">
              <button type="button" className="btn btn-ghost" onClick={() => assignModalRef.current?.close()}>إلغاء</button>
              <button type="submit" className="btn btn-primary" disabled={submitting || !assignTech || assignTech === currentTechId}>
                {submitting ? <Spinner /> : "حفظ"}
              </button>
            </div>
          </form>
        </div>
        <form method="dialog" className="modal-backdrop"><button>close</button></form>
      </dialog>

      {/* Remove Technician Modal */}
      <dialog ref={removeModalRef} className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg">إزالة الفني</h3>
          <p className="py-3">
            هل تريد إزالة <strong>{technicianName(technician)}</strong> من هذا الطلب؟
          </p>
          <div className="modal-action">
            <form method="dialog"><button className="btn btn-ghost">إلغاء</button></form>
            <button className="btn btn-error" onClick={() => saveTechnician(null, removeModalRef)} disabled={submitting}>
              {submitting ? <Spinner /> : "إزالة"}
            </button>
          </div>
        </div>
        <form method="dialog" className="modal-backdrop"><button>close</button></form>
      </dialog>

      {/* Status Update Modal */}
      <dialog ref={statusModalRef} className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg mb-3">تحديث الحالة</h3>
          <p className="text-base-content/70">
            سيتم تغيير حالة الطلب إلى:{" "}
            <span className="font-bold">{statusLabel(nextStatus)}</span>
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
              {submitting ? <Spinner /> : "تأكيد"}
            </button>
          </div>
        </div>
        <form method="dialog" className="modal-backdrop"><button>close</button></form>
      </dialog>
    </div>
  );
}
