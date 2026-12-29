import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { ImageOff, ImagePlus, Plus, Trash2 } from "lucide-react";
import { toastError } from "../../utils/toastError.js";
import SlideDetails from "../details/SlideDetails.jsx";
import TablePanel from "../ui/TablePanel.jsx";
import Status from "../ui/Status.jsx";
import RowActions from "../ui/RowActions.jsx";
import SignedImage from "../ui/SignedImage.jsx";
import { rowClick } from "../../utils/rowClick.js";
import { WRITABLE, pickWritable } from "../../utils/writableFields.js";
import { createFormData } from "../../utils/formData.js";
import {
  getOnboardingSlides, createOnboardingSlide, updateOnboardingSlide, deleteOnboardingSlide,
} from "../../services/appService.js";

const EMPTY_FORM = { order: "", title_ar: "", title: "", subtitle_ar: "", subtitle: "", is_active: true };

// Fields the form can show an error under; anything else goes to a toast.
const FORM_FIELDS = ["order", "title", "title_ar", "subtitle", "subtitle_ar", "image"];

function FieldError({ id, message }) {
  if (!message) return null;
  return <p id={id} className="mt-1 text-xs text-(--ink-danger)">{message}</p>;
}

function NoImage({ className = "" }) {
  return (
    <span className={`flex items-center justify-center rounded-box bg-base-200 text-base-content/50 ${className}`} aria-hidden="true">
      <ImageOff size={18} />
    </span>
  );
}

/** JSON body for the text fields, with `order` as a number. */
function fieldsPayload(form) {
  return pickWritable({ ...form, order: Number(form.order) }, WRITABLE.onboardingSlide);
}

export default function OnboardingSlides() {
  const [slides, setSlides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewing, setViewing] = useState(null);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const formModalRef = useRef(null);
  const deleteModalRef = useRef(null);
  const imageInputRef = useRef(null);

  function showSlides(data) {
    const list = Array.isArray(data) ? data : data?.results ?? [];
    setSlides([...list].sort((a, b) => (a.order ?? 0) - (b.order ?? 0)));
    setLoading(false);
  }

  function showLoadError(err) {
    setSlides([]);
    setLoading(false);
    toastError(err);
  }

  // Reloads keep the list on screen: state changes only once the answer is in.
  const load = () => getOnboardingSlides().then(showSlides, showLoadError);

  useEffect(() => {
    getOnboardingSlides().then(showSlides, showLoadError);
  }, []);

  function setImage(file) {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    setImageFile(file);
    setImagePreview(file ? URL.createObjectURL(file) : null);
  }

  function openForm(slide) {
    setEditing(slide);
    const nextOrder = slides.reduce((max, s) => Math.max(max, s.order ?? 0), 0) + 1;
    setForm(slide ? {
      order: String(slide.order ?? ""),
      title_ar: slide.title_ar ?? "",
      title: slide.title ?? "",
      subtitle_ar: slide.subtitle_ar ?? "",
      subtitle: slide.subtitle ?? "",
      is_active: slide.is_active ?? true,
    } : { ...EMPTY_FORM, order: String(nextOrder) });
    setErrors({});
    setImage(null);
    setRemoveImage(false);
    formModalRef.current?.showModal();
  }

  function set(key) {
    return (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  function pickImage(e) {
    const file = e.target.files?.[0] ?? null;
    e.target.value = ""; // picking the same file again still fires onChange
    if (!file) return;
    setErrors((er) => ({ ...er, image: undefined }));
    setImage(file);
    setRemoveImage(false);
  }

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
        // Text as JSON first, then the new image as multipart.
        saved = await updateOnboardingSlide(editing.id, { ...fields, ...(removeImage ? { image: null } : {}) });
        if (imageFile) {
          const data = new FormData();
          data.append("image", imageFile);
          saved = await updateOnboardingSlide(editing.id, data);
        }
        toast.success("تم تحديث الشريحة");
      } else {
        saved = await createOnboardingSlide(imageFile ? createFormData(fields, imageFile, "image") : fields);
        toast.success("تمت إضافة الشريحة");
      }
      formModalRef.current?.close();
      load();
    } catch (err) {
      // If the text was saved but the image failed, the next save is an edit.
      if (saved && saved !== editing) setEditing(saved);
      showErrors(err);
    } finally {
      setSubmitting(false);
    }
  }

  function openDelete(slide) {
    setDeleting(slide);
    deleteModalRef.current?.showModal();
  }

  async function handleDelete() {
    setSubmitting(true);
    try {
      await deleteOnboardingSlide(deleting.id);
      toast.success("تم حذف الشريحة");
      deleteModalRef.current?.close();
      load();
    } catch (err) {
      toastError(err);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleHide() {
    setSubmitting(true);
    try {
      await updateOnboardingSlide(deleting.id, { is_active: false });
      toast.success("تم إخفاء الشريحة من التطبيق");
      deleteModalRef.current?.close();
      load();
    } catch (err) {
      toastError(err);
    } finally {
      setSubmitting(false);
    }
  }

  const slideName = (s) => s?.title_ar || s?.title || `شريحة ${s?.order ?? ""}`;
  const shownImage = imagePreview || (!removeImage && editing?.image) || null;

  return (
    <div className="max-w-4xl space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-base-content/70">
          تظهر الشرائح النشطة عند فتح التطبيق لأول مرة، بترتيب رقم الشريحة.
        </p>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => openForm(null)}>
          <Plus size={16} aria-hidden="true" /> إضافة شريحة
        </button>
      </div>

      <TablePanel loading={loading} empty={slides.length === 0} emptyTitle="لا توجد شرائح" emptyHint="أضف أول شريحة لتظهر في التطبيق.">
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">الترتيب</th>
              <th scope="col">الصورة</th>
              <th scope="col">العنوان</th>
              <th scope="col">الحالة</th>
              <th scope="col"><span className="sr-only">إجراءات</span></th>
            </tr>
          </thead>
          <tbody>
            {slides.map((s) => (
              <tr key={s.id} {...rowClick(() => setViewing(s))}>
                <td className="cell-index tabular-nums">{s.order}</td>
                <td>
                  <SignedImage
                    src={s.image}
                    alt=""
                    loading="lazy"
                    className="h-14 w-14 rounded-box bg-base-200 object-cover"
                    fallback={<NoImage className="h-14 w-14" />}
                  />
                </td>
                <td>
                  <span className="cell-title"><bdi>{s.title_ar || s.title || "بدون عنوان"}</bdi></span>
                  {(s.subtitle_ar || s.subtitle) && (
                    <span className="cell-sub line-clamp-2"><bdi>{s.subtitle_ar || s.subtitle}</bdi></span>
                  )}
                </td>
                <td><Status tone={s.is_active ? "success" : undefined}>{s.is_active ? "ظاهرة" : "مخفية"}</Status></td>
                <td className="cell-actions">
                  <RowActions name={slideName(s)} onView={() => setViewing(s)} onEdit={() => openForm(s)}
                    onDelete={() => openDelete(s)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TablePanel>

      {/* Form modal */}
      <dialog ref={formModalRef} className="modal" onClose={() => setImage(null)}>
        <div className="modal-box max-w-lg">
          <h3 className="mb-4 text-lg font-bold">{editing ? "تعديل الشريحة" : "إضافة شريحة"}</h3>
          <form onSubmit={handleSubmit} className="space-y-3">
            {/* Image */}
            <div className="flex items-center gap-4">
              {shownImage ? (
                <img src={shownImage} alt="" className="h-20 w-20 shrink-0 rounded-box bg-base-200 object-cover" />
              ) : (
                <NoImage className="h-20 w-20 shrink-0" />
              )}
              <div className="flex flex-wrap items-center gap-2">
                <input ref={imageInputRef} type="file" accept="image/*" className="sr-only" tabIndex={-1}
                  aria-label="صورة الشريحة" aria-describedby="slide-image-error" onChange={pickImage} />
                <button type="button" className="btn btn-sm btn-outline" onClick={() => imageInputRef.current?.click()}>
                  <ImagePlus size={15} aria-hidden="true" /> {shownImage ? "تغيير الصورة" : "إضافة صورة"}
                </button>
                {shownImage && (
                  <button type="button" className="btn btn-sm btn-ghost text-error"
                    onClick={() => { setImage(null); if (editing?.image) setRemoveImage(true); }}>
                    <Trash2 size={15} aria-hidden="true" /> إزالة
                  </button>
                )}
              </div>
            </div>
            <FieldError id="slide-image-error" message={errors.image} />

            <fieldset className="fieldset">
              <label className="label" htmlFor="slide-order">الترتيب *</label>
              <input id="slide-order" type="number" min="1" step="1" dir="ltr" required
                className={`input input-bordered w-32 ${errors.order ? "input-error" : ""}`}
                value={form.order} onChange={set("order")}
                aria-invalid={Boolean(errors.order)} aria-describedby="slide-order-hint slide-order-error" />
              <p id="slide-order-hint" className="text-xs text-base-content/70">رقم لا يتكرر بين الشرائح (1، 2، 3…).</p>
              <FieldError id="slide-order-error" message={errors.order} />
            </fieldset>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <fieldset className="fieldset">
                <label className="label" htmlFor="slide-title-ar">العنوان (عربي)</label>
                <input id="slide-title-ar" dir="auto" className={`input input-bordered w-full ${errors.title_ar ? "input-error" : ""}`}
                  value={form.title_ar} onChange={set("title_ar")}
                  aria-invalid={Boolean(errors.title_ar)} aria-describedby="slide-title-ar-error" />
                <FieldError id="slide-title-ar-error" message={errors.title_ar} />
              </fieldset>
              <fieldset className="fieldset">
                <label className="label" htmlFor="slide-title">العنوان (إنجليزي)</label>
                <input id="slide-title" dir="ltr" className={`input input-bordered w-full ${errors.title ? "input-error" : ""}`}
                  value={form.title} onChange={set("title")}
                  aria-invalid={Boolean(errors.title)} aria-describedby="slide-title-error" />
                <FieldError id="slide-title-error" message={errors.title} />
              </fieldset>
              <fieldset className="fieldset">
                <label className="label" htmlFor="slide-subtitle-ar">الوصف (عربي)</label>
                <textarea id="slide-subtitle-ar" dir="auto" rows={2} className={`textarea textarea-bordered w-full ${errors.subtitle_ar ? "textarea-error" : ""}`}
                  value={form.subtitle_ar} onChange={set("subtitle_ar")}
                  aria-invalid={Boolean(errors.subtitle_ar)} aria-describedby="slide-subtitle-ar-error" />
                <FieldError id="slide-subtitle-ar-error" message={errors.subtitle_ar} />
              </fieldset>
              <fieldset className="fieldset">
                <label className="label" htmlFor="slide-subtitle">الوصف (إنجليزي)</label>
                <textarea id="slide-subtitle" dir="ltr" rows={2} className={`textarea textarea-bordered w-full ${errors.subtitle ? "textarea-error" : ""}`}
                  value={form.subtitle} onChange={set("subtitle")}
                  aria-invalid={Boolean(errors.subtitle)} aria-describedby="slide-subtitle-error" />
                <FieldError id="slide-subtitle-error" message={errors.subtitle} />
              </fieldset>
            </div>

            <label className="label cursor-pointer justify-start gap-3">
              <input type="checkbox" className="checkbox checkbox-primary" checked={form.is_active}
                onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))} />
              <span>ظاهرة في التطبيق</span>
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

      {/* Delete modal */}
      <dialog ref={deleteModalRef} className="modal">
        <div className="modal-box">
          <h3 className="text-lg font-bold">حذف الشريحة</h3>
          <p className="py-3">هل تريد حذف <strong><bdi>{slideName(deleting)}</bdi></strong> نهائياً؟</p>
          {deleting?.is_active && (
            <p className="text-sm text-base-content/70">لإخفائها من التطبيق مع إبقائها هنا، اختر «إخفاء» بدلاً من الحذف.</p>
          )}
          <div className="modal-action">
            <form method="dialog"><button className="btn btn-ghost">إلغاء</button></form>
            {deleting?.is_active && (
              <button className="btn btn-outline" onClick={handleHide} disabled={submitting}>إخفاء</button>
            )}
            <button className="btn btn-error" onClick={handleDelete} disabled={submitting}>
              {submitting ? <span className="loading loading-spinner loading-sm" /> : "حذف"}
            </button>
          </div>
        </div>
        <form method="dialog" className="modal-backdrop"><button>close</button></form>
      </dialog>

      <SlideDetails record={viewing} onClose={() => setViewing(null)} />
    </div>
  );
}
