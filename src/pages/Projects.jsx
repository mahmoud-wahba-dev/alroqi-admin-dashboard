import { useEffect, useRef, useState } from "react";
import { MapPin, Plus } from "lucide-react";
import toast from "react-hot-toast";
import { toastError } from "../utils/toastError.js";
import {
  getProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
} from "../services/propertiesService.js";
import { loadLocalized } from "../utils/localized.js";
import ProjectDetails from "../components/details/ProjectDetails.jsx";
import Pagination, { PAGE_SIZE } from "../components/ui/Pagination.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import TablePanel from "../components/ui/TablePanel.jsx";
import Status from "../components/ui/Status.jsx";
import RowActions from "../components/ui/RowActions.jsx";
import SortByUpdated from "../components/ui/SortByUpdated.jsx";
import { formatDateTime, rowNumber } from "../utils/format.js";
import { orderingParam, sortByUpdatedAt } from "../utils/sortByUpdated.js";
import { rowClick } from "../utils/rowClick.js";
import { WRITABLE, pickWritable } from "../utils/writableFields.js";

const EMPTY_FORM = {
  name_en: "", name_ar: "", description_en: "", description_ar: "",
  city_en: "", city_ar: "", district_en: "", district_ar: "",
  location: "", is_active: true,
};

export default function Projects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [count, setCount] = useState(null);
  const [sortDir, setSortDir] = useState("desc");
  const [opening, setOpening] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [viewing, setViewing] = useState(null);
  const [editing, setEditing] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const formModalRef = useRef(null);
  const deleteModalRef = useRef(null);

  async function load() {
    setLoading(true);
    try {
      const data = await getProjects({ page, page_size: PAGE_SIZE, ordering: orderingParam(sortDir) });
      setTotalPages(data?.total_pages ?? 1);
      setCount(data?.count ?? null);
      setProjects(sortByUpdatedAt(data?.results ?? (Array.isArray(data) ? data : []), sortDir));
    } catch (err) {
      toastError(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [page, sortDir]);

  function openCreate() {
    setEditing(null); setForm(EMPTY_FORM);
    formModalRef.current?.showModal();
  }

  async function openEdit(row) {
    setOpening(true);
    let p;
    try {
      p = await loadLocalized((options) => getProject(row.id, options), ["name", "description", "city", "district"]);
    } catch (err) {
      toastError(err);
      return;
    } finally {
      setOpening(false);
    }
    setEditing(p);
    setForm({
      name_en: p.name_en || "", name_ar: p.name_ar || "",
      description_en: p.description_en || "", description_ar: p.description_ar || "",
      city_en: p.city_en || "", city_ar: p.city_ar || "",
      district_en: p.district_en || "", district_ar: p.district_ar || "",
      location: p.location || "",
      is_active: p.is_active ?? true,
    });
    formModalRef.current?.showModal();
  }

  function set(key) {
    return (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = pickWritable(form, WRITABLE.project);
      if (editing) {
        await updateProject(editing.id, payload);
        toast.success("تم تحديث المشروع");
      } else {
        await createProject(payload);
        toast.success("تم إنشاء المشروع");
      }
      formModalRef.current?.close();
      load();
    } catch (err) {
      toastError(err);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    setSubmitting(true);
    try {
      await deleteProject(deleting.id);
      toast.success("تم حذف المشروع");
      deleteModalRef.current?.close();
      setDeleting(null);
      if (projects.length === 1 && page > 1) setPage(page - 1);
      else load();
    } catch (err) {
      toastError(err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader title="المشاريع" subtitle="المشاريع العقارية ومدنها">
        <SortByUpdated value={sortDir} onChange={(dir) => { setSortDir(dir); setPage(1); }} />
        <button className="btn btn-primary btn-sm" onClick={openCreate} disabled={opening}>
          <Plus size={16} /> إضافة مشروع
        </button>
      </PageHeader>

      <TablePanel loading={loading} empty={projects.length === 0} emptyTitle="لا توجد مشاريع"
        emptyHint="أضف أول مشروع لتبدأ بإضافة العمارات والوحدات."
        footer={<Pagination page={page} totalPages={totalPages} count={count} pageSize={PAGE_SIZE} onChange={setPage} />}>
        <table className="data-table">
          <thead>
            <tr><th className="cell-index">#</th><th>المشروع</th><th>المدينة والحي</th><th>الموقع</th><th>الحالة</th><th>آخر تحديث</th><th><span className="sr-only">إجراءات</span></th></tr>
          </thead>
          <tbody>
            {projects.map((p, index) => (
              <tr key={p.id} {...rowClick(() => setViewing(p))}>
                <td className="cell-index">{rowNumber(index, page)}</td>
                <td>
                  <span className="cell-title">{p.name_ar || p.name || p.name_en}</span>
                  {p.name_en && <span className="cell-sub"><bdi dir="ltr">{p.name_en}</bdi></span>}
                </td>
                <td>
                  {p.city_ar || p.city || p.city_en || "—"}
                  {(p.district_ar || p.district || p.district_en) && (
                    <span className="cell-sub">{p.district_ar || p.district || p.district_en}</span>
                  )}
                </td>
                <td className="cell-nowrap">
                  {p.location ? (
                    <span className="inline-flex items-center gap-1 text-xs">
                      <MapPin size={13} aria-hidden="true" />
                      {p.location}
                    </span>
                  ) : <span className="cell-muted">—</span>}
                </td>
                <td><Status tone={p.is_active ? "success" : undefined}>{p.is_active ? "نشط" : "غير نشط"}</Status></td>
                <td className="cell-muted cell-nowrap">{formatDateTime(p.updated_at)}</td>
                <td className="cell-actions">
                  <RowActions name={p.name_ar || p.name_en} disabled={opening} onView={() => setViewing(p)} onEdit={() => openEdit(p)}
                    onDelete={() => { setDeleting(p); deleteModalRef.current?.showModal(); }} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TablePanel>

      {/* Form Modal */}
      <dialog ref={formModalRef} className="modal">
        <div className="modal-box max-w-lg">
          <h3 className="font-bold text-lg mb-4">{editing ? "تعديل المشروع" : "إضافة مشروع جديد"}</h3>
          {editing && (
            <p className="text-xs text-base-content/60 mb-3">
              حقول للقراءة فقط من الـ API: المعرّف، تاريخ الإنشاء، آخر تحديث — لا تُرسل في الحفظ.
            </p>
          )}
          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <fieldset className="fieldset">
                <label className="label">الاسم بالعربية *</label>
                <input className="input input-bordered w-full" required value={form.name_ar} onChange={set("name_ar")} />
              </fieldset>
              <fieldset className="fieldset">
                <label className="label">الاسم بالإنجليزية *</label>
                <input className="input input-bordered w-full" required value={form.name_en} onChange={set("name_en")} dir="ltr" />
              </fieldset>
              <fieldset className="fieldset">
                <label className="label">المدينة (عربي)</label>
                <input className="input input-bordered w-full" value={form.city_ar} onChange={set("city_ar")} />
              </fieldset>
              <fieldset className="fieldset">
                <label className="label">المدينة (إنجليزي)</label>
                <input className="input input-bordered w-full" value={form.city_en} onChange={set("city_en")} dir="ltr" />
              </fieldset>
              <fieldset className="fieldset">
                <label className="label">الحي (عربي)</label>
                <input className="input input-bordered w-full" maxLength={200} value={form.district_ar} onChange={set("district_ar")} />
              </fieldset>
              <fieldset className="fieldset">
                <label className="label">الحي (إنجليزي)</label>
                <input className="input input-bordered w-full" maxLength={200} value={form.district_en} onChange={set("district_en")} dir="ltr" />
              </fieldset>
            </div>
            <fieldset className="fieldset">
              <label className="label">الوصف (عربي)</label>
              <textarea className="textarea textarea-bordered w-full" rows={2} value={form.description_ar} onChange={set("description_ar")} />
            </fieldset>
            <fieldset className="fieldset">
              <label className="label">الوصف (إنجليزي)</label>
              <textarea className="textarea textarea-bordered w-full" rows={2} value={form.description_en} onChange={set("description_en")} dir="ltr" />
            </fieldset>
            <fieldset className="fieldset">
              <label className="label">
                <MapPin size={14} className="inline-block align-middle me-1" aria-hidden="true" />
                الموقع
              </label>
              <input className="input input-bordered w-full" placeholder="مثال: الرياض - حي النرجس"
                value={form.location} onChange={set("location")} />
              <p className="text-xs text-base-content/70 mt-1">الموقع العام للمشروع — يظهر لجميع الوحدات والعمارات التابعة له.</p>
            </fieldset>
            <label className="label cursor-pointer gap-3 justify-start">
              <input type="checkbox" className="checkbox checkbox-primary" checked={form.is_active}
                onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))} />
              <span>مشروع نشط</span>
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
          <h3 className="font-bold text-lg">حذف المشروع</h3>
          <p className="py-3">هل أنت متأكد من حذف مشروع <strong>{deleting?.name_ar || deleting?.name}</strong>؟</p>
          <div className="alert alert-warning text-sm mb-3">لا يمكن الحذف إذا كانت هناك عمارات مرتبطة.</div>
          <div className="modal-action">
            <form method="dialog"><button className="btn btn-ghost">إلغاء</button></form>
            <button className="btn btn-error" onClick={handleDelete} disabled={submitting}>
              {submitting ? <span className="loading loading-spinner loading-sm" /> : "حذف"}
            </button>
          </div>
        </div>
        <form method="dialog" className="modal-backdrop"><button>close</button></form>
      </dialog>

      <ProjectDetails record={viewing} onClose={() => setViewing(null)} />
    </div>
  );
}
