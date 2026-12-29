import { useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import toast from "react-hot-toast";
import { toastError } from "../utils/toastError.js";
import {
  getAdminCategories,
  getAdminCategory,
  createCategory,
  updateCategory,
  deleteCategory,
} from "../services/maintenanceService.js";
import { loadLocalized } from "../utils/localized.js";
import CategoryDetails from "../components/details/CategoryDetails.jsx";
import Pagination, { PAGE_SIZE } from "../components/ui/Pagination.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import TablePanel from "../components/ui/TablePanel.jsx";
import { formatDateTime, rowNumber } from "../utils/format.js";
import Status from "../components/ui/Status.jsx";
import RowActions from "../components/ui/RowActions.jsx";
import SortByUpdated from "../components/ui/SortByUpdated.jsx";
import { orderingParam, sortByUpdatedAt } from "../utils/sortByUpdated.js";
import { rowClick } from "../utils/rowClick.js";
import { WRITABLE, pickWritable } from "../utils/writableFields.js";

const EMPTY_FORM = { slug: "", name_en: "", name_ar: "", sort_order: 0, is_active: true };

export default function MaintenanceCategories() {
  const [categories, setCategories] = useState([]);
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
      const data = await getAdminCategories({
        page,
        page_size: PAGE_SIZE,
        ordering: orderingParam(sortDir),
      });
      setTotalPages(data?.total_pages ?? 1);
      setCount(data?.count ?? null);
      setCategories(sortByUpdatedAt(data?.results ?? (Array.isArray(data) ? data : []), sortDir));
    } catch (err) {
      toastError(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [page, sortDir]);

  function openCreate() {
    setEditing(null);
    setForm(EMPTY_FORM);
    formModalRef.current?.showModal();
  }

  async function openEdit(row) {
    setOpening(true);
    let cat;
    try {
      cat = await loadLocalized((options) => getAdminCategory(row.id, options), ["name"]);
    } catch (err) {
      toastError(err);
      return;
    } finally {
      setOpening(false);
    }
    setEditing(cat);
    setForm({
      slug: cat.slug,
      name_en: cat.name_en || "",
      name_ar: cat.name_ar || "",
      sort_order: cat.sort_order ?? 0,
      is_active: cat.is_active ?? true,
    });
    formModalRef.current?.showModal();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = pickWritable(form, WRITABLE.category);
      if (editing) {
        await updateCategory(editing.id, payload);
        toast.success("تم تحديث الفئة");
      } else {
        await createCategory(payload);
        toast.success("تم إنشاء الفئة");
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
    if (!deleting) return;
    setSubmitting(true);
    try {
      await deleteCategory(deleting.id);
      toast.success("تم حذف الفئة");
      deleteModalRef.current?.close();
      setDeleting(null);
      if (categories.length === 1 && page > 1) setPage(page - 1);
      else load();
    } catch (err) {
      toastError(err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader title="فئات الصيانة" subtitle="الفئات التي يختار منها العميل عند إرسال طلب">
        <SortByUpdated value={sortDir} onChange={(dir) => { setSortDir(dir); setPage(1); }} />
        <button className="btn btn-primary btn-sm" onClick={openCreate} disabled={opening}>
          <Plus size={16} /> إضافة فئة
        </button>
      </PageHeader>

      <TablePanel loading={loading} empty={categories.length === 0} emptyTitle="لا توجد فئات"
        emptyHint="أضف فئة ليتمكن العملاء من إرسال طلبات الصيانة."
        footer={<Pagination page={page} totalPages={totalPages} count={count} pageSize={PAGE_SIZE} onChange={setPage} />}>
        <table className="data-table">
          <thead>
            <tr><th className="cell-index">#</th><th>الفئة</th><th>المعرف</th><th>الترتيب</th><th>الفنيون</th><th>الحالة</th><th>آخر تحديث</th><th><span className="sr-only">إجراءات</span></th></tr>
          </thead>
          <tbody>
            {categories.map((cat, index) => (
              <tr key={cat.id} {...rowClick(() => setViewing(cat))}>
                <td className="cell-index">{rowNumber(index, page)}</td>
                <td>
                  <span className="cell-title">{cat.name_ar || cat.name || cat.name_en}</span>
                  {cat.name_en && <span className="cell-sub"><bdi dir="ltr">{cat.name_en}</bdi></span>}
                </td>
                <td><bdi dir="ltr" className="cell-muted">{cat.slug}</bdi></td>
                <td>{cat.sort_order ?? "—"}</td>
                <td className="tabular-nums">
                  {cat.technicians_count == null ? <span className="cell-muted">—</span> : cat.technicians_count}
                </td>
                <td><Status tone={cat.is_active ? "success" : undefined}>{cat.is_active ? "مفعّلة" : "مخفية"}</Status></td>
                <td className="cell-muted cell-nowrap">{formatDateTime(cat.updated_at)}</td>
                <td className="cell-actions">
                  <RowActions name={cat.name_ar || cat.name_en} disabled={opening} onView={() => setViewing(cat)} onEdit={() => openEdit(cat)}
                    onDelete={() => { setDeleting(cat); deleteModalRef.current?.showModal(); }} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TablePanel>

      {/* Form Modal */}
      <dialog ref={formModalRef} className="modal">
        <div className="modal-box">
          <h3 className="font-bold text-lg mb-4">{editing ? "تعديل الفئة" : "إضافة فئة جديدة"}</h3>
          <form onSubmit={handleSubmit} className="space-y-3">
            <fieldset className="fieldset">
              <label className="label">الاسم بالعربية *</label>
              <input className="input input-bordered w-full" required value={form.name_ar}
                onChange={(e) => setForm((f) => ({ ...f, name_ar: e.target.value }))} />
            </fieldset>
            <fieldset className="fieldset">
              <label className="label">الاسم بالإنجليزية *</label>
              <input className="input input-bordered w-full" required value={form.name_en} dir="ltr"
                onChange={(e) => setForm((f) => ({ ...f, name_en: e.target.value }))} />
            </fieldset>
            <fieldset className="fieldset">
              <label className="label">المعرف (slug) *</label>
              <input className="input input-bordered w-full" required value={form.slug} dir="ltr"
                placeholder="e.g. plumbing" onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))} />
            </fieldset>
            <fieldset className="fieldset">
              <label className="label">الترتيب</label>
              <input type="number" className="input input-bordered w-full" value={form.sort_order} dir="ltr"
                onChange={(e) => setForm((f) => ({ ...f, sort_order: Number(e.target.value) }))} />
            </fieldset>
            <label className="label cursor-pointer gap-3 justify-start">
              <input type="checkbox" className="checkbox checkbox-primary" checked={form.is_active}
                onChange={(e) => setForm((f) => ({ ...f, is_active: e.target.checked }))} />
              <span>مفعّل</span>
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
          <h3 className="font-bold text-lg">حذف الفئة</h3>
          <p className="py-3">هل أنت متأكد من حذف فئة <strong>{deleting?.name_ar || deleting?.name}</strong>؟</p>
          <div className="alert alert-warning text-sm mb-3">لا يمكن الحذف إذا كانت هناك طلبات مرتبطة بهذه الفئة.</div>
          <div className="modal-action">
            <form method="dialog"><button className="btn btn-ghost">إلغاء</button></form>
            <button className="btn btn-error" onClick={handleDelete} disabled={submitting}>
              {submitting ? <span className="loading loading-spinner loading-sm" /> : "حذف"}
            </button>
          </div>
        </div>
        <form method="dialog" className="modal-backdrop"><button>close</button></form>
      </dialog>

      <CategoryDetails kind="maintenance" record={viewing} onClose={() => setViewing(null)} />
    </div>
  );
}
