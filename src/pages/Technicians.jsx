import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ImagePlus, Plus, Search, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { toastError } from "../utils/toastError.js";
import {
  getTechnicians, createTechnician, updateTechnician, deleteTechnician,
} from "../services/techniciansService.js";
import { getAllAdminCategories } from "../services/maintenanceService.js";
import TechnicianDetails from "../components/details/TechnicianDetails.jsx";
import Pagination, { PAGE_SIZE } from "../components/ui/Pagination.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import TablePanel from "../components/ui/TablePanel.jsx";
import Status from "../components/ui/Status.jsx";
import RowActions from "../components/ui/RowActions.jsx";
import PhoneField from "../components/ui/PhoneField.jsx";
import TechnicianAvatar from "../components/ui/TechnicianAvatar.jsx";
import { rowNumber } from "../utils/format.js";
import { toFullPhone, toLocalPhone } from "../utils/phone.js";
import { technicianName } from "../utils/requestStatus.js";
import { rowClick } from "../utils/rowClick.js";
import { WRITABLE, pickWritable } from "../utils/writableFields.js";
import { createFormData } from "../utils/formData.js";

const EMPTY_FORM = { name_ar: "", name_en: "", phone: "", national_id: "", categories: [], is_active: true };
const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const MAX_CHIPS = 3;

// Fields the form can show an error under; anything else goes to a toast.
const FORM_FIELDS = ["name_ar", "name_en", "phone", "national_id", "categories", "photo"];

function FieldError({ id, message }) {
  if (!message) return null;
  return <p id={id} className="mt-1 text-xs text-(--ink-danger)">{message}</p>;
}

/** JSON body for the text fields. Empty phone and ID are sent as null (cleared). */
function fieldsPayload(form) {
  return pickWritable(
    {
      ...form,
      name_ar: form.name_ar.trim(),
      name_en: form.name_en.trim(),
      phone: form.phone ? toFullPhone(form.phone) : null,
      national_id: form.national_id.trim() || null,
    },
    WRITABLE.technician,
  );
}

export default function Technicians() {
  const [categories, setCategories] = useState([]);
  const [page, setPage] = useState(1);
  const [reloads, setReloads] = useState(0);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [filterCategory, setFilterCategory] = useState("");
  const [filterActive, setFilterActive] = useState("");
  const [form, setForm] = useState(EMPTY_FORM);
  const [viewing, setViewing] = useState(null);
  const [editing, setEditing] = useState(null);
  const [errors, setErrors] = useState({});
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState(null);
  const [removePhoto, setRemovePhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [deleteBlocked, setDeleteBlocked] = useState("");
  const formModalRef = useRef(null);
  const deleteModalRef = useRef(null);
  const photoInputRef = useRef(null);

  useEffect(() => {
    getAllAdminCategories().then(setCategories).catch(toastError);
  }, []);

  // The page is loading until a result for the current query arrives.
  const query = JSON.stringify({
    page,
    page_size: PAGE_SIZE,
    ...(search ? { search } : {}),
    ...(filterCategory ? { category: filterCategory } : {}),
    ...(filterActive ? { is_active: filterActive } : {}),
    reloads,
  });
  const [result, setResult] = useState({ query: null, data: null });
  const loading = result.query !== query;
  const data = result.data;
  const technicians = data?.results ?? (Array.isArray(data) ? data : []);
  const totalPages = data?.total_pages ?? 1;
  const count = data?.count ?? null;

  useEffect(() => {
    let cancelled = false;
    const params = JSON.parse(query);
    delete params.reloads; // only there to force a reload
    getTechnicians(params)
      .then((d) => { if (!cancelled) setResult({ query, data: d }); })
      .catch((err) => {
        if (cancelled) return;
        toastError(err);
        setResult({ query, data: null });
      });
    return () => { cancelled = true; };
  }, [query]);

  const load = () => setReloads((n) => n + 1);

  const categoryName = (id) => {
    const c = categories.find((cat) => cat.id === id);
    return c ? c.name_ar || c.name || c.name_en : "";
  };

  function setPhoto(file) {
    if (photoPreview) URL.revokeObjectURL(photoPreview);
    setPhotoFile(file);
    setPhotoPreview(file ? URL.createObjectURL(file) : null);
  }

  function openForm(tech) {
    setEditing(tech);
    setForm(tech ? {
      name_ar: tech.name_ar || "",
      name_en: tech.name_en || "",
      phone: tech.phone ? toLocalPhone(tech.phone) : "",
      national_id: tech.national_id || "",
      categories: tech.categories ?? [],
      is_active: tech.is_active ?? true,
    } : EMPTY_FORM);
    setErrors({});
    setPhoto(null);
    setRemovePhoto(false);
    formModalRef.current?.showModal();
  }

  function set(key) {
    return (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  function toggleCategory(id) {
    setForm((f) => ({
      ...f,
      categories: f.categories.includes(id) ? f.categories.filter((c) => c !== id) : [...f.categories, id],
    }));
  }

  function pickPhoto(e) {
    const file = e.target.files?.[0] ?? null;
    e.target.value = ""; // picking the same file again still fires onChange
    if (!file) return;
    if (file.size > MAX_PHOTO_BYTES) {
      setErrors((er) => ({ ...er, photo: "حجم الصورة يجب أن يكون أقل من 5 ميجابايت." }));
      return;
    }
    setErrors((er) => ({ ...er, photo: undefined }));
    setPhoto(file);
    setRemovePhoto(false);
  }

  // Shows the server's messages under their fields; anything else as a toast.
  function showErrors(err) {
    const byField = {};
    for (const e of err.errors ?? []) {
      if (FORM_FIELDS.includes(e.field) && !byField[e.field]) byField[e.field] = e.message;
    }
    setErrors(byField);
    if (Object.keys(byField).length === 0) toastError(err);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setErrors({});
    const fields = fieldsPayload(form);
    let saved = editing;
    try {
      if (editing) {
        // Text fields as JSON, so an empty category list can be sent; the photo after.
        saved = await updateTechnician(editing.id, { ...fields, ...(removePhoto ? { photo: null } : {}) });
        if (photoFile) {
          const data = new FormData();
          data.append("photo", photoFile);
          saved = await updateTechnician(editing.id, data);
        }
        toast.success("تم تحديث بيانات الفني");
      } else {
        saved = await createTechnician(photoFile ? createFormData(fields, photoFile, "photo") : fields);
        toast.success("تمت إضافة الفني");
      }
      formModalRef.current?.close();
      load();
    } catch (err) {
      // If the text was saved but the photo failed, the next save is an edit.
      if (saved && saved !== editing) setEditing(saved);
      showErrors(err);
    } finally {
      setSubmitting(false);
    }
  }

  function openDelete(tech) {
    setDeleting(tech);
    setDeleteBlocked("");
    deleteModalRef.current?.showModal();
  }

  async function handleDelete() {
    setSubmitting(true);
    try {
      await deleteTechnician(deleting.id);
      toast.success("تم حذف الفني");
      deleteModalRef.current?.close();
      if (technicians.length === 1 && page > 1) setPage(page - 1);
      else load();
    } catch (err) {
      // 409: they are, or were, on a request. They can only be deactivated.
      if (err.status === 409) setDeleteBlocked(err.detail || err.message);
      else toastError(err);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeactivate() {
    setSubmitting(true);
    try {
      await updateTechnician(deleting.id, { is_active: false });
      toast.success("تم إلغاء تفعيل الفني");
      deleteModalRef.current?.close();
      load();
    } catch (err) {
      toastError(err);
    } finally {
      setSubmitting(false);
    }
  }

  const shownPhoto = photoPreview ?? (removePhoto ? null : editing?.photo);
  const filtered = Boolean(search || filterCategory || filterActive);

  return (
    <div className="space-y-5">
      <PageHeader title="الفنيون" subtitle="الفنيون الذين يُعيَّنون لطلبات الصيانة. لا يسجّلون الدخول.">
        <select className="select select-sm w-44" aria-label="الفئة" value={filterCategory}
          onChange={(e) => { setFilterCategory(e.target.value); setPage(1); }}>
          <option value="">كل الفئات</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name_ar || c.name || c.name_en}</option>)}
        </select>
        <select className="select select-sm w-36" aria-label="الحالة" value={filterActive}
          onChange={(e) => { setFilterActive(e.target.value); setPage(1); }}>
          <option value="">كل الحالات</option>
          <option value="true">نشط</option>
          <option value="false">غير نشط</option>
        </select>
        <form onSubmit={(e) => { e.preventDefault(); setSearch(searchInput.trim()); setPage(1); }}>
          <label className="input input-sm flex w-52 items-center gap-2">
            <Search size={14} className="text-base-content/60" aria-hidden="true" />
            <input type="search" placeholder="الاسم، الجوال أو الهوية" aria-label="بحث" className="grow"
              value={searchInput} onChange={(e) => setSearchInput(e.target.value)} />
          </label>
        </form>
        <button className="btn btn-primary btn-sm" onClick={() => openForm(null)}>
          <Plus size={16} /> إضافة فني
        </button>
      </PageHeader>

      <TablePanel loading={loading} empty={technicians.length === 0}
        emptyTitle={filtered ? "لا يوجد فنيون مطابقون" : "لا يوجد فنيون"}
        emptyHint={filtered ? "غيّر البحث أو الفلاتر." : "أضف فنياً لتتمكن من تعيينه لطلبات الصيانة."}
        footer={<Pagination page={page} totalPages={totalPages} count={count} pageSize={PAGE_SIZE} onChange={setPage} />}>
        <table className="data-table">
          <thead>
            <tr>
              <th className="cell-index">#</th>
              <th>الفني</th><th>الجوال</th><th>رقم الهوية</th><th>الفئات</th><th>طلبات مفتوحة</th><th>الحالة</th>
              <th><span className="sr-only">إجراءات</span></th>
            </tr>
          </thead>
          <tbody>
            {technicians.map((t, index) => {
              const chips = (t.categories ?? []).map(categoryName).filter(Boolean);
              return (
                <tr key={t.id} {...rowClick(() => setViewing(t))}>
                  <td className="cell-index">{rowNumber(index, page)}</td>
                  <td>
                    <div className="flex items-center gap-3">
                      <TechnicianAvatar technician={t} />
                      <div className="min-w-0">
                        <span className="cell-title">{technicianName(t)}</span>
                        {t.name_en && <span className="cell-sub"><bdi dir="ltr">{t.name_en}</bdi></span>}
                      </div>
                    </div>
                  </td>
                  <td className="cell-nowrap">{t.phone ? <bdi dir="ltr">{t.phone}</bdi> : <span className="cell-muted">—</span>}</td>
                  <td className="cell-nowrap">{t.national_id ? <bdi dir="ltr">{t.national_id}</bdi> : <span className="cell-muted">—</span>}</td>
                  <td>
                    {chips.length === 0 ? (
                      <span className="cell-muted">—</span>
                    ) : (
                      <div className="flex max-w-64 flex-wrap gap-1">
                        {chips.slice(0, MAX_CHIPS).map((name) => <span key={name} className="tag">{name}</span>)}
                        {chips.length > MAX_CHIPS && (
                          <span className="tag" title={chips.slice(MAX_CHIPS).join("، ")}>+{chips.length - MAX_CHIPS}</span>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="cell-nowrap">
                    <Link to={`/maintenance?technician=${t.id}`} className="link link-hover tabular-nums"
                      aria-label={`طلبات ${technicianName(t)}: ${t.open_requests_count ?? 0} مفتوحة`}>
                      {t.open_requests_count ?? 0}
                    </Link>
                  </td>
                  <td><Status tone={t.is_active ? "success" : undefined}>{t.is_active ? "نشط" : "غير نشط"}</Status></td>
                  <td className="cell-actions">
                    <RowActions name={technicianName(t)} onView={() => setViewing(t)} onEdit={() => openForm(t)}
                      onDelete={() => openDelete(t)} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </TablePanel>

      {/* Form Modal */}
      <dialog ref={formModalRef} className="modal" onClose={() => setPhoto(null)}>
        <div className="modal-box max-w-lg">
          <h3 className="font-bold text-lg mb-4">{editing ? "تعديل بيانات الفني" : "إضافة فني"}</h3>
          <form onSubmit={handleSubmit} className="space-y-3">
            {/* Photo */}
            <div className="flex items-center gap-4">
              {shownPhoto ? (
                <img src={shownPhoto} alt="صورة الفني" className="size-16 shrink-0 rounded-full bg-base-200 object-cover" />
              ) : (
                <span className="avatar-initial size-16 text-xl" aria-hidden="true">
                  {(form.name_ar || form.name_en).trim().charAt(0) || "؟"}
                </span>
              )}
              <div className="flex flex-wrap gap-2">
                <input ref={photoInputRef} id="tech-photo" type="file" accept="image/*" className="sr-only"
                  aria-describedby="tech-photo-hint tech-photo-error" onChange={pickPhoto} />
                <button type="button" className="btn btn-sm btn-outline" onClick={() => photoInputRef.current?.click()}>
                  <ImagePlus size={15} aria-hidden="true" /> {shownPhoto ? "تغيير الصورة" : "إضافة صورة"}
                </button>
                {shownPhoto && (
                  <button type="button" className="btn btn-sm btn-ghost text-error"
                    onClick={() => { setPhoto(null); if (editing?.photo) setRemovePhoto(true); }}>
                    <Trash2 size={15} aria-hidden="true" /> إزالة
                  </button>
                )}
                <p id="tech-photo-hint" className="w-full text-xs text-base-content/70">اختياري، حتى 5 ميجابايت.</p>
              </div>
            </div>
            <FieldError id="tech-photo-error" message={errors.photo} />

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <fieldset className="fieldset">
                <label className="label" htmlFor="tech-name-ar">الاسم بالعربية *</label>
                <input id="tech-name-ar" className={`input input-bordered w-full ${errors.name_ar ? "input-error" : ""}`}
                  required maxLength={200} value={form.name_ar} onChange={set("name_ar")}
                  aria-invalid={Boolean(errors.name_ar)} aria-describedby="tech-name-ar-error" />
                <FieldError id="tech-name-ar-error" message={errors.name_ar} />
              </fieldset>
              <fieldset className="fieldset">
                <label className="label" htmlFor="tech-name-en">الاسم بالإنجليزية *</label>
                <input id="tech-name-en" dir="ltr" className={`input input-bordered w-full ${errors.name_en ? "input-error" : ""}`}
                  required maxLength={200} value={form.name_en} onChange={set("name_en")}
                  aria-invalid={Boolean(errors.name_en)} aria-describedby="tech-name-en-error" />
                <FieldError id="tech-name-en-error" message={errors.name_en} />
              </fieldset>
            </div>

            <PhoneField label="رقم الجوال" name="tech-phone" pattern="5[0-9]{8}" title="9 أرقام تبدأ بالرقم 5"
              autoComplete="off" value={form.phone} error={errors.phone && { message: errors.phone }}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} />

            <fieldset className="fieldset">
              <label className="label" htmlFor="tech-national-id">رقم الهوية</label>
              <input id="tech-national-id" dir="ltr" inputMode="numeric" maxLength={20}
                className={`input input-bordered w-full ${errors.national_id ? "input-error" : ""}`}
                value={form.national_id} onChange={set("national_id")}
                aria-invalid={Boolean(errors.national_id)} aria-describedby="tech-national-id-error" />
              <FieldError id="tech-national-id-error" message={errors.national_id} />
            </fieldset>

            <fieldset className="fieldset">
              <legend className="fieldset-legend">الفئات</legend>
              {categories.length === 0 ? (
                <p className="text-sm text-base-content/70">لا توجد فئات صيانة.</p>
              ) : (
                <div className="grid max-h-44 grid-cols-1 gap-1 overflow-y-auto rounded-box border border-base-300 p-2 sm:grid-cols-2">
                  {categories.map((c) => (
                    <label key={c.id} className="flex cursor-pointer items-center gap-2 rounded-field px-2 py-1.5 hover:bg-base-200">
                      <input type="checkbox" className="checkbox checkbox-sm checkbox-primary"
                        checked={form.categories.includes(c.id)} onChange={() => toggleCategory(c.id)} />
                      <span className="text-sm">
                        {c.name_ar || c.name || c.name_en}
                        {c.is_active === false && <span className="text-base-content/60"> (مخفية)</span>}
                      </span>
                    </label>
                  ))}
                </div>
              )}
              <FieldError id="tech-categories-error" message={errors.categories} />
            </fieldset>

            <label className="label cursor-pointer gap-3 justify-start">
              <input type="checkbox" className="checkbox checkbox-primary" checked={form.is_active}
                onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))} />
              <span>نشط (يمكن تعيينه للطلبات)</span>
            </label>

            <div className="modal-action">
              <button type="button" className="btn btn-ghost" onClick={() => formModalRef.current?.close()}>إلغاء</button>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? <span className="loading loading-spinner loading-sm" /> : "حفظ"}
              </button>
            </div>
          </form>
        </div>
        <form method="dialog" className="modal-backdrop"><button>close</button></form>
      </dialog>

      {/* Delete Modal */}
      <dialog ref={deleteModalRef} className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg">حذف الفني</h3>
          {deleteBlocked ? (
            <>
              <div role="alert" className="alert alert-warning my-3 text-sm">{deleteBlocked}</div>
              <p className="text-sm text-base-content/70">
                {deleting?.is_active
                  ? "إلغاء التفعيل يخفيه من قائمة الاختيار، ويبقى على الطلبات المعيّن لها."
                  : "هذا الفني غير نشط بالفعل."}
              </p>
            </>
          ) : (
            <p className="py-3">هل أنت متأكد من حذف <strong>{technicianName(deleting)}</strong>؟</p>
          )}
          <div className="modal-action">
            <form method="dialog"><button className="btn btn-ghost">إلغاء</button></form>
            {deleteBlocked ? (
              deleting?.is_active && (
                <button className="btn btn-warning" onClick={handleDeactivate} disabled={submitting}>
                  {submitting ? <span className="loading loading-spinner loading-sm" /> : "إلغاء التفعيل"}
                </button>
              )
            ) : (
              <button className="btn btn-error" onClick={handleDelete} disabled={submitting}>
                {submitting ? <span className="loading loading-spinner loading-sm" /> : "حذف"}
              </button>
            )}
          </div>
        </div>
        <form method="dialog" className="modal-backdrop"><button>close</button></form>
      </dialog>

      <TechnicianDetails record={viewing} categoryName={categoryName} onClose={() => setViewing(null)} />
    </div>
  );
}
