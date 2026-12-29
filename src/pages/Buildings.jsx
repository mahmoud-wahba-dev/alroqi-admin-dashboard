import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Plus } from "lucide-react";
import toast from "react-hot-toast";
import { toastError } from "../utils/toastError.js";
import {
  getBuildings, getBuilding, createBuilding, updateBuilding, deleteBuilding,
  getAllProjects,
} from "../services/propertiesService.js";
import { loadLocalized } from "../utils/localized.js";
import BuildingDetails from "../components/details/BuildingDetails.jsx";
import Pagination, { PAGE_SIZE } from "../components/ui/Pagination.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import TablePanel from "../components/ui/TablePanel.jsx";
import { formatDateTime, rowNumber } from "../utils/format.js";
import RowActions from "../components/ui/RowActions.jsx";
import SortByUpdated from "../components/ui/SortByUpdated.jsx";
import { orderingParam, sortByUpdatedAt } from "../utils/sortByUpdated.js";
import { rowClick } from "../utils/rowClick.js";
import { WRITABLE, pickWritable } from "../utils/writableFields.js";
import { coordinateErrors, toPoint } from "../utils/coordinates.js";

const LocationPicker = lazy(() => import("../components/ui/LocationPicker.jsx"));

const EMPTY_FORM = {
  project: "", number: "", name_en: "", name_ar: "", floors: 1, latitude: "", longitude: "",
};

export default function Buildings() {
  const [buildings, setBuildings] = useState([]);
  const [projects, setProjects] = useState([]);
  const [filterProject, setFilterProject] = useState("");
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [count, setCount] = useState(null);
  const [sortDir, setSortDir] = useState("desc");
  const [opening, setOpening] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({}); // location fields only
  const [formOpen, setFormOpen] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [editing, setEditing] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const formModalRef = useRef(null);
  const deleteModalRef = useRef(null);

  async function loadProjects() {
    try {
      setProjects(await getAllProjects());
    } catch (err) {
      toastError(err);
    }
  }

  async function load() {
    setLoading(true);
    try {
      const params = {
        page,
        page_size: PAGE_SIZE,
        ordering: orderingParam(sortDir),
        ...(filterProject ? { project: filterProject } : {}),
      };
      const data = await getBuildings(params);
      setTotalPages(data?.total_pages ?? 1);
      setCount(data?.count ?? null);
      setBuildings(sortByUpdatedAt(data?.results ?? (Array.isArray(data) ? data : []), sortDir));
    } catch (err) {
      toastError(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadProjects(); }, []);
  useEffect(() => { load(); }, [filterProject, page, sortDir]);

  function set(key) { return (e) => setForm((f) => ({ ...f, [key]: e.target.value })); }

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, project: filterProject });
    setErrors({});
    setFormOpen(true);
    formModalRef.current?.showModal();
  }

  async function openEdit(row) {
    setOpening(true);
    let b;
    try {
      b = await loadLocalized((options) => getBuilding(row.id, options), ["name"]);
    } catch (err) {
      toastError(err);
      return;
    } finally {
      setOpening(false);
    }
    setEditing(b);
    setForm({
      ...EMPTY_FORM,
      project: b.project || "",
      number: b.number || "",
      name_en: b.name_en || "",
      name_ar: b.name_ar || "",
      floors: b.floors ?? 1,
      latitude: b.latitude ?? "",
      longitude: b.longitude ?? "",
    });
    setErrors({});
    setFormOpen(true);
    formModalRef.current?.showModal();
  }

  // Shows the server's location messages at the map; anything else as a toast.
  function showErrors(err) {
    const location = (err.errors ?? []).filter((e) => e.field === "latitude" || e.field === "longitude");
    setErrors(Object.fromEntries(location.map((e) => [e.field, e.message])));
    if (location.length === 0 || location.length < err.errors.length) toastError(err);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    const point = toPoint(form);
    const saved = editing && toPoint(editing);
    // A building saved without a location can still have its other fields edited.
    const stillEmpty = editing && !saved && !form.latitude && !form.longitude;
    if (!point && !stillEmpty) {
      const found = coordinateErrors(form);
      setErrors(found);
      e.currentTarget.elements[found.latitude ? "latitude" : "longitude"]?.focus();
      return;
    }
    setErrors({});
    setSubmitting(true);
    // An edit sends the location only when it changed.
    const moved = point && !(saved && saved.lat === point.lat && saved.lng === point.lng);
    try {
      const payload = pickWritable(
        {
          ...form,
          floors: Number(form.floors),
          latitude: moved ? point.lat : undefined,
          longitude: moved ? point.lng : undefined,
        },
        WRITABLE.building,
      );
      if (editing) {
        await updateBuilding(editing.id, payload);
        toast.success("تم تحديث العمارة");
      } else {
        await createBuilding(payload);
        toast.success("تم إنشاء العمارة");
      }
      formModalRef.current?.close();
      load();
    } catch (err) {
      showErrors(err);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete() {
    setSubmitting(true);
    try {
      await deleteBuilding(deleting.id);
      toast.success("تم حذف العمارة");
      deleteModalRef.current?.close();
      setDeleting(null);
      if (buildings.length === 1 && page > 1) setPage(page - 1);
      else load();
    } catch (err) {
      toastError(err);
    } finally {
      setSubmitting(false);
    }
  }

  function projectName(id) {
    const project = projects.find((p) => p.id === id);
    return project?.name_ar || project?.name || project?.name_en || "—";
  }

  return (
    <div className="space-y-5">
      <PageHeader title="العمارات" subtitle="العمارات التابعة لكل مشروع">
        <select
          className="select select-sm w-44"
          aria-label="المشروع"
          value={filterProject}
          onChange={(e) => { setFilterProject(e.target.value); setPage(1); }}
        >
          <option value="">كل المشاريع</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>{p.name_ar || p.name}</option>
          ))}
        </select>
        <SortByUpdated value={sortDir} onChange={(dir) => { setSortDir(dir); setPage(1); }} />
        <button className="btn btn-primary btn-sm" onClick={openCreate} disabled={opening}>
          <Plus size={16} /> إضافة عمارة
        </button>
      </PageHeader>

      <TablePanel loading={loading} empty={buildings.length === 0} emptyTitle="لا توجد عمارات"
        emptyHint="اختر مشروعاً آخر، أو أضف عمارة جديدة."
        footer={<Pagination page={page} totalPages={totalPages} count={count} pageSize={PAGE_SIZE} onChange={setPage} />}>
        <table className="data-table">
          <thead>
            <tr><th className="cell-index">#</th><th>العمارة</th><th>المشروع</th><th>الطوابق</th><th>آخر تحديث</th><th><span className="sr-only">إجراءات</span></th></tr>
          </thead>
          <tbody>
            {buildings.map((b, index) => {
              const name = b.name_ar || b.name || b.name_en;
              return (
                <tr key={b.id} {...rowClick(() => setViewing(b))}>
                  <td className="cell-index">{rowNumber(index, page)}</td>
                  <td>
                    <span className="cell-title">{name || <>عمارة <bdi>{b.number}</bdi></>}</span>
                    {name && <span className="cell-sub">عمارة <bdi>{b.number}</bdi></span>}
                  </td>
                  <td>{projectName(b.project)}</td>
                  <td>{b.floors ?? "—"}</td>
                  <td className="cell-muted cell-nowrap">{formatDateTime(b.updated_at)}</td>
                  <td className="cell-actions">
                    <RowActions name={`العمارة ${b.number}`} disabled={opening} onView={() => setViewing(b)} onEdit={() => openEdit(b)}
                      onDelete={() => { setDeleting(b); deleteModalRef.current?.showModal(); }} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </TablePanel>

      {/* Form Modal */}
      <dialog ref={formModalRef} className="modal" onClose={(e) => setFormOpen(e.currentTarget.open)}>
        <div className="modal-box max-w-2xl">
          <h3 className="font-bold text-lg mb-4">{editing ? "تعديل العمارة" : "إضافة عمارة"}</h3>
          {editing && (
            <p className="text-xs text-base-content/60 mb-3">
              حقول للقراءة فقط من الـ API: المعرّف، تاريخ الإنشاء، آخر تحديث.
            </p>
          )}
          <form onSubmit={handleSubmit} className="space-y-3">
            <fieldset className="fieldset">
              <label className="label">المشروع *</label>
              <select className="select select-bordered w-full" required value={form.project} onChange={set("project")}>
                <option value="">اختر مشروعاً</option>
                {projects.map((p) => <option key={p.id} value={p.id}>{p.name_ar || p.name}</option>)}
              </select>
            </fieldset>
            <div className="grid grid-cols-2 gap-3">
              <fieldset className="fieldset">
                <label className="label">الاسم (عربي)</label>
                <input className="input input-bordered w-full" value={form.name_ar} onChange={set("name_ar")} />
              </fieldset>
              <fieldset className="fieldset">
                <label className="label">الاسم (إنجليزي)</label>
                <input className="input input-bordered w-full" value={form.name_en} onChange={set("name_en")} dir="ltr" />
              </fieldset>
              <fieldset className="fieldset">
                <label className="label">رقم العمارة *</label>
                <input className="input input-bordered w-full" required value={form.number} onChange={set("number")} dir="ltr" />
              </fieldset>
              <fieldset className="fieldset">
                <label className="label">عدد الطوابق</label>
                <input type="number" min="1" className="input input-bordered w-full" value={form.floors}
                  onChange={(e) => setForm((f) => ({ ...f, floors: Number(e.target.value) }))} dir="ltr" />
              </fieldset>
            </div>
            {formOpen && (
              <fieldset className="fieldset">
                <legend className="label">موقع العمارة *</legend>
                <Suspense fallback={<div className="skeleton h-96 w-full" role="status" aria-label="جارٍ تحميل الخريطة" />}>
                  <LocationPicker latitude={form.latitude} longitude={form.longitude} errors={errors}
                    onChange={(point) => { setForm((f) => ({ ...f, ...point })); setErrors({}); }} />
                </Suspense>
              </fieldset>
            )}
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
          <h3 className="font-bold text-lg">حذف العمارة</h3>
          <p className="py-3">هل أنت متأكد من حذف عمارة <strong>{deleting?.name_ar || deleting?.name || deleting?.number}</strong>؟</p>
          <div className="alert alert-warning text-sm mb-3">لا يمكن الحذف إذا كانت هناك وحدات مرتبطة.</div>
          <div className="modal-action">
            <form method="dialog"><button className="btn btn-ghost">إلغاء</button></form>
            <button className="btn btn-error" onClick={handleDelete} disabled={submitting}>
              {submitting ? <span className="loading loading-spinner loading-sm" /> : "حذف"}
            </button>
          </div>
        </div>
        <form method="dialog" className="modal-backdrop"><button>close</button></form>
      </dialog>

      <BuildingDetails record={viewing} projectName={projectName} onClose={() => setViewing(null)} />
    </div>
  );
}
