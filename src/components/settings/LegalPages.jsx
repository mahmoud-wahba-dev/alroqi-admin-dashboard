import { lazy, Suspense, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { Eye, Pencil, Plus, Trash2 } from "lucide-react";
import { toastError } from "../../utils/toastError.js";
import Status from "../ui/Status.jsx";
import { WRITABLE, pickWritable } from "../../utils/writableFields.js";
import {
  getLegalPages, getLegalPage, createLegalPage, updateLegalPage, deleteLegalPage,
} from "../../services/appService.js";

const RichTextEditor = lazy(() => import("../ui/RichTextEditor.jsx"));

// The app has one page of each type and asks for it by type.
const PAGE_TYPES = [
  { key: "terms", label: "الشروط والأحكام" },
  { key: "privacy", label: "سياسة الخصوصية" },
  { key: "about", label: "من نحن" },
];

const EMPTY_FORM = { title_ar: "", title: "", content_ar: "", content: "" };

// Fields the form can show an error under; anything else goes to a toast.
const FORM_FIELDS = ["page_type", "title", "title_ar", "content", "content_ar"];

function toForm(page) {
  return {
    title_ar: page?.title_ar ?? "",
    title: page?.title ?? "",
    content_ar: page?.content_ar ?? "",
    content: page?.content ?? "",
  };
}

/** The page's HTML as plain text, for the card excerpt. Nothing is rendered. */
function plainText(html) {
  if (!html) return "";
  const spaced = html.replace(/<[^>]*>/g, " ");
  const decoded = new DOMParser().parseFromString(spaced, "text/html").body.textContent ?? "";
  return decoded.replace(/\s+/g, " ").trim();
}

// Renders the staff's HTML in a sandboxed frame: no scripts, no access to the
// dashboard's page or session.
function HtmlPreview({ html, lang, title }) {
  const dir = lang === "ar" ? "rtl" : "ltr";
  const doc = `<!doctype html><html lang="${lang}" dir="${dir}"><head><meta charset="utf-8">
<style>body{font-family:system-ui,sans-serif;line-height:1.7;margin:16px;color:#1f2937}img{max-width:100%}</style>
</head><body>${html || ""}</body></html>`;
  return (
    <iframe
      title={title}
      sandbox=""
      srcDoc={doc}
      className="h-64 w-full rounded-box border border-base-300 bg-white"
    />
  );
}

function FieldError({ id, message }) {
  if (!message) return null;
  return <p id={id} className="mt-1 text-xs text-(--ink-danger)">{message}</p>;
}

/** The editor mounts once the page's text is in, so it always starts with the right content. */
function ContentField({ id, label, dir, lang, value, onChange, error, loading }) {
  const skeleton = <div className="skeleton h-60 w-full" role="status" aria-label="جارٍ تحميل المحرر" />;
  return (
    <fieldset className="fieldset" aria-describedby={error ? `${id}-error` : undefined}>
      <span className="label">{label}</span>
      {loading ? skeleton : (
        <Suspense fallback={skeleton}>
          <RichTextEditor label={label} dir={dir} lang={lang} value={value} onChange={onChange} />
        </Suspense>
      )}
      <FieldError id={`${id}-error`} message={error} />
    </fieldset>
  );
}

export default function LegalPages() {
  const [pages, setPages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [editingType, setEditingType] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formLoading, setFormLoading] = useState(false);
  const [preview, setPreview] = useState(false);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const formModalRef = useRef(null);
  const deleteModalRef = useRef(null);

  function showPages(data) {
    setPages(Array.isArray(data) ? data : data?.results ?? []);
    setLoadFailed(false);
    setLoading(false);
  }

  function showLoadError(err) {
    setLoadFailed(true);
    setLoading(false);
    toastError(err);
  }

  // Reloads keep the cards on screen: state changes only once the answer is in.
  const load = () => getLegalPages().then(showPages, showLoadError);

  useEffect(() => {
    getLegalPages().then(showPages, showLoadError);
  }, []);

  const pageOf = (type) => pages.find((p) => p.page_type === type);
  const typeLabel = (type) => PAGE_TYPES.find((t) => t.key === type)?.label ?? type;

  async function openForm(type) {
    const existing = pageOf(type);
    setEditingType(type);
    setEditingId(existing?.id ?? null);
    setErrors({});
    setPreview(false);
    setForm(existing ? toForm(existing) : EMPTY_FORM);
    formModalRef.current?.showModal();
    if (!existing) return;
    // The list may not carry both languages in full: load the page itself.
    setFormLoading(true);
    try {
      setForm(toForm(await getLegalPage(existing.id)));
    } catch (err) {
      toastError(err);
    } finally {
      setFormLoading(false);
    }
  }

  function set(key) {
    return (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  function setContent(key) {
    return (html) => setForm((f) => ({ ...f, [key]: html }));
  }

  function showErrors(err) {
    const byField = {};
    for (const e of err.errors ?? []) {
      if (FORM_FIELDS.includes(e.field) && !byField[e.field]) byField[e.field] = e.message;
    }
    setErrors(byField);
    if (Object.keys(byField).length === 0) toastError(err);
    else setPreview(false); // show the fields with their errors
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setErrors({});
    try {
      if (editingId) {
        await updateLegalPage(editingId, pickWritable(form, WRITABLE.legalPage));
        toast.success("تم حفظ الصفحة");
      } else {
        await createLegalPage(pickWritable({ ...form, page_type: editingType }, WRITABLE.legalPage));
        toast.success("تم نشر الصفحة في التطبيق");
      }
      formModalRef.current?.close();
      load();
    } catch (err) {
      showErrors(err);
    } finally {
      setSubmitting(false);
    }
  }

  function openDelete(page) {
    setDeleting(page);
    deleteModalRef.current?.showModal();
  }

  async function handleDelete() {
    setSubmitting(true);
    try {
      await deleteLegalPage(deleting.id);
      toast.success("تم حذف الصفحة");
      deleteModalRef.current?.close();
      load();
    } catch (err) {
      toastError(err);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-3xl space-y-3" role="status" aria-label="جارٍ تحميل الصفحات القانونية">
        <div className="skeleton h-4 w-72" />
        {[0, 1, 2].map((i) => (
          <div key={i} className="panel space-y-3 p-5">
            <div className="flex items-center gap-3">
              <div className="skeleton h-5 w-36 flex-1" />
              <div className="skeleton h-5 w-14 rounded-full" />
              <div className="skeleton h-5 w-16 rounded-full" />
            </div>
            <div className="skeleton h-4 w-full" />
            <div className="skeleton h-4 w-3/4" />
            <div className="skeleton h-8 w-24 rounded-lg" />
          </div>
        ))}
      </div>
    );
  }

  const fieldProps = (key) => ({
    id: `legal-${key}`,
    value: form[key],
    onChange: set(key),
    "aria-invalid": errors[key] ? true : undefined,
    "aria-describedby": errors[key] ? `legal-${key}-error` : undefined,
    disabled: formLoading,
  });

  return (
    <div className="max-w-3xl space-y-3">
      <p className="text-sm text-base-content/70">
        تظهر هذه الصفحات في تطبيق العملاء. الصفحة غير المنشورة يعرض التطبيق بدلاً منها رسالة خطأ.
      </p>

      {PAGE_TYPES.map(({ key, label }) => {
        const page = pageOf(key);
        const excerpt = plainText(page?.content_ar || page?.content);
        return (
          <section key={key} className="panel p-5" aria-labelledby={`legal-card-${key}`}>
            <div className="flex flex-wrap items-center gap-3">
              <h3 id={`legal-card-${key}`} className="flex-1 font-semibold">
                {page ? <bdi>{page.title_ar || page.title || label}</bdi> : label}
              </h3>
              <span className="tag"><bdi dir="ltr">{key}</bdi></span>
              {page ? <Status tone="success">منشورة</Status> : <Status tone="warning">غير منشورة</Status>}
            </div>
            {page ? (
              <p className="mt-2 line-clamp-3 text-sm text-base-content/70"><bdi>{excerpt || "بدون محتوى"}</bdi></p>
            ) : (
              <p className="mt-2 text-sm text-base-content/70">غير منشورة — التطبيق يعرض خطأ عند فتحها.</p>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              {page ? (
                <>
                  <button type="button" className="btn btn-sm btn-outline whitespace-nowrap" onClick={() => openForm(key)}>
                    <Pencil size={14} aria-hidden="true" /> تعديل
                  </button>
                  <button type="button" className="btn btn-sm btn-ghost text-error whitespace-nowrap" onClick={() => openDelete(page)}>
                    <Trash2 size={14} aria-hidden="true" /> حذف
                  </button>
                </>
              ) : (
                <button type="button" className="btn btn-sm btn-primary whitespace-nowrap" onClick={() => openForm(key)} disabled={loadFailed}>
                  <Plus size={14} aria-hidden="true" /> إنشاء الصفحة
                </button>
              )}
            </div>
          </section>
        );
      })}

      {/* Create / edit modal */}
      <dialog ref={formModalRef} className="modal">
        <div className="modal-box max-w-3xl">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-lg font-bold">
              {editingId ? "تعديل" : "إنشاء"} {typeLabel(editingType)}
            </h3>
            <div role="tablist" aria-label="طريقة العرض" className="seg-tabs" data-size="sm">
              <button type="button" role="tab" aria-selected={!preview} className="seg-tab" onClick={() => setPreview(false)}>
                <Pencil size={14} aria-hidden="true" className="me-1" /> تحرير
              </button>
              <button type="button" role="tab" aria-selected={preview} className="seg-tab" onClick={() => setPreview(true)}>
                <Eye size={14} aria-hidden="true" className="me-1" /> معاينة
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3" noValidate>
            {errors.page_type && <div role="alert" className="alert alert-error text-sm">{errors.page_type}</div>}

            {preview ? (
              <div className="space-y-4">
                <div>
                  <p className="mb-1 text-sm font-semibold"><bdi>{form.title_ar || "بدون عنوان"}</bdi></p>
                  <HtmlPreview html={form.content_ar} lang="ar" title="معاينة المحتوى العربي" />
                </div>
                <div>
                  <p className="mb-1 text-sm font-semibold" dir="ltr">{form.title || "Untitled"}</p>
                  <HtmlPreview html={form.content} lang="en" title="معاينة المحتوى الإنجليزي" />
                </div>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <fieldset className="fieldset">
                    <label className="label" htmlFor="legal-title_ar">العنوان (عربي)</label>
                    <input className="input input-bordered w-full" dir="auto" {...fieldProps("title_ar")} />
                    <FieldError id="legal-title_ar-error" message={errors.title_ar} />
                  </fieldset>
                  <fieldset className="fieldset">
                    <label className="label" htmlFor="legal-title">العنوان (إنجليزي)</label>
                    <input className="input input-bordered w-full" dir="ltr" {...fieldProps("title")} />
                    <FieldError id="legal-title-error" message={errors.title} />
                  </fieldset>
                </div>
                <ContentField
                  key={`content_ar-${editingType}`}
                  id="legal-content_ar"
                  label="المحتوى (عربي)"
                  dir="rtl"
                  lang="ar"
                  value={form.content_ar}
                  onChange={setContent("content_ar")}
                  error={errors.content_ar}
                  loading={!editingType || formLoading}
                />
                <ContentField
                  key={`content-${editingType}`}
                  id="legal-content"
                  label="المحتوى (إنجليزي)"
                  dir="ltr"
                  lang="en"
                  value={form.content}
                  onChange={setContent("content")}
                  error={errors.content}
                  loading={!editingType || formLoading}
                />
                <p className="text-xs text-base-content/70">
                  استخدم شريط الأدوات للتنسيق (عناوين، قوائم، روابط). اضغط «معاينة» للاطلاع على الشكل النهائي قبل الحفظ.
                </p>
              </>
            )}

            <div className="modal-action">
              <button type="button" className="btn btn-ghost" onClick={() => formModalRef.current?.close()}>إلغاء</button>
              <button type="submit" className="btn btn-primary" disabled={submitting || formLoading}>
                {submitting || formLoading ? <span className="loading loading-spinner loading-sm" /> : editingId ? "حفظ" : "نشر"}
              </button>
            </div>
          </form>
        </div>
        <form method="dialog" className="modal-backdrop"><button>close</button></form>
      </dialog>

      {/* Delete modal */}
      <dialog ref={deleteModalRef} className="modal">
        <div className="modal-box">
          <h3 className="text-lg font-bold">حذف الصفحة</h3>
          <p className="py-3">
            هل تريد حذف <strong>{typeLabel(deleting?.page_type)}</strong>؟
          </p>
          <div className="alert alert-warning text-sm">
            بعد الحذف يعرض التطبيق خطأ عند فتح هذه الصفحة حتى تُنشأ من جديد. لتغيير النص استخدم «تعديل» بدلاً من الحذف.
          </div>
          <div className="modal-action">
            <form method="dialog"><button className="btn btn-ghost">إلغاء</button></form>
            <button className="btn btn-error" onClick={handleDelete} disabled={submitting}>
              {submitting ? <span className="loading loading-spinner loading-sm" /> : "حذف"}
            </button>
          </div>
        </div>
        <form method="dialog" className="modal-backdrop"><button>close</button></form>
      </dialog>
    </div>
  );
}
