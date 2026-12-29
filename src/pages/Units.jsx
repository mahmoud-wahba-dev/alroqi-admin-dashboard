import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Plus } from "lucide-react";
import toast from "react-hot-toast";
import { toastError } from "../utils/toastError.js";
import {
  getUnits, getUnit, createUnit, updateUnit, deleteUnit,
  getAllProjects, getAllBuildings,
} from "../services/propertiesService.js";
import UnitDetails from "../components/details/UnitDetails.jsx";
import Pagination, { PAGE_SIZE } from "../components/ui/Pagination.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import TablePanel from "../components/ui/TablePanel.jsx";
import Status from "../components/ui/Status.jsx";
import RowActions from "../components/ui/RowActions.jsx";
import OwnershipActions from "../components/ui/OwnershipActions.jsx";
import SortByUpdated from "../components/ui/SortByUpdated.jsx";
import { formatDateTime, formatNumber, rowNumber } from "../utils/format.js";
import { orderingParam, sortByUpdatedAt } from "../utils/sortByUpdated.js";
import { rowClick } from "../utils/rowClick.js";
import { WRITABLE, pickWritable } from "../utils/writableFields.js";
import { UNIT_STATUSES, UNIT_STATUS_LABEL, UNIT_STATUS_TONE, UNIT_TYPES, UNIT_TYPE_LABEL } from "../utils/unitStatus.js";

const EMPTY_FORM = { building: "", number: "", floor: 1, unit_type: "apartment", area: "", bedrooms: 1, bathrooms: 1, price: "", status: "available" };

export default function Units() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [units, setUnits] = useState([]);
  const [projects, setProjects] = useState([]);
  const [buildings, setBuildings] = useState([]);
  const [filterProject, setFilterProject] = useState("");
  const [filterBuilding, setFilterBuilding] = useState("");
  const [filterOwnership, setFilterOwnership] = useState(() =>
    searchParams.get("ownership") === "pending" ? "pending" : ""
  );
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [count, setCount] = useState(null);
  const [sortDir, setSortDir] = useState("desc");
  const [form, setForm] = useState(EMPTY_FORM);
  const [viewing, setViewing] = useState(null);
  const [editing, setEditing] = useState(null);
  const [opening, setOpening] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const formModalRef = useRef(null);
  const deleteModalRef = useRef(null);

  // The form needs every building; the filter shows the chosen project's only.
  useEffect(() => {
    getAllProjects().then(setProjects).catch(toastError);
    getAllBuildings().then(setBuildings).catch(toastError);
  }, []);

  useEffect(() => {
    setFilterOwnership(searchParams.get("ownership") === "pending" ? "pending" : "");
  }, [searchParams]);

  function changeOwnershipFilter(value) {
    setFilterOwnership(value);
    setPage(1);
    if (value === "pending") setSearchParams({ ownership: "pending" }, { replace: true });
    else setSearchParams({}, { replace: true });
  }

  const filterBuildings = filterProject ? buildings.filter((b) => b.project === filterProject) : [];

  // Unit numbers repeat across buildings, so rows and options name the building too.
  function projectName(building) {
    const project = projects.find((p) => p.id === building?.project);
    return project?.name_ar || project?.name || project?.name_en || "";
  }
  function buildingLabel(b) {
    if (!b) return "";
    const name = b.name_ar || b.name || projectName(b);
    return name ? `${name} · عمارة ${b.number}` : `عمارة ${b.number}`;
  }
  const buildingById = Object.fromEntries(buildings.map((b) => [b.id, b]));
  function placeOf(unit) {
    const building = buildingById[unit.building];
    return { building: buildingLabel(building), project: projectName(building) };
  }

  async function load() {
    setLoading(true);
    try {
      const params = { page, page_size: PAGE_SIZE, ordering: orderingParam(sortDir) };
      if (filterBuilding) params.building = filterBuilding;
      else if (filterProject) params.project = filterProject;
      if (filterOwnership) params.ownership = filterOwnership;
      const data = await getUnits(params);
      setTotalPages(data?.total_pages ?? 1);
      setCount(data?.count ?? null);
      setUnits(sortByUpdatedAt(data?.results ?? (Array.isArray(data) ? data : []), sortDir));
    } catch (err) {
      toastError(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, [filterProject, filterBuilding, filterOwnership, page, sortDir]);

  function set(key) { return (e) => setForm((f) => ({ ...f, [key]: e.target.value })); }

  function openCreate() {
    setEditing(null);
    setForm({ ...EMPTY_FORM, building: filterBuilding });
    formModalRef.current?.showModal();
  }

  async function openEdit(row) {
    setOpening(true);
    let u;
    try {
      u = await getUnit(row.id);
    } catch (err) {
      toastError(err);
      return;
    } finally {
      setOpening(false);
    }
    setEditing(u);
    setForm({
      building: u.building || u.building_id || "",
      number: u.number || "",
      floor: u.floor ?? 1,
      unit_type: u.unit_type || "apartment",
      area: u.area ?? "",
      bedrooms: u.bedrooms ?? 1,
      bathrooms: u.bathrooms ?? 1,
      price: u.price || "",
      status: u.status || "available",
    });
    formModalRef.current?.showModal();
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const payload = pickWritable(
        {
          ...form,
          floor: Number(form.floor),
          bedrooms: Number(form.bedrooms),
          bathrooms: Number(form.bathrooms),
        },
        WRITABLE.unit,
      );
      // An empty string is not a valid number, so leave the optional price out when blank.
      if (payload.price === "") delete payload.price;
      // Area is optional: null saves no area, and clears an existing one.
      if (payload.area === "") payload.area = null;
      if (editing) {
        await updateUnit(editing.id, payload);
        toast.success("تم تحديث الوحدة");
      } else {
        await createUnit(payload);
        toast.success("تم إنشاء الوحدة");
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
      await deleteUnit(deleting.id);
      toast.success("تم حذف الوحدة");
      deleteModalRef.current?.close();
      setDeleting(null);
      if (units.length === 1 && page > 1) setPage(page - 1);
      else load();
    } catch (err) {
      toastError(err);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-5">
      <PageHeader title="الوحدات" subtitle="الأسعار والمساحات وحالة البيع وملكية كل وحدة">
        <select className="select select-sm w-44" aria-label="المشروع" value={filterProject}
          onChange={(e) => { setFilterProject(e.target.value); setFilterBuilding(""); setPage(1); }}>
          <option value="">كل المشاريع</option>
          {projects.map((p) => <option key={p.id} value={p.id}>{p.name_ar || p.name}</option>)}
        </select>
        {filterBuildings.length > 0 && (
          <select className="select select-sm w-52" aria-label="العمارة" value={filterBuilding}
            onChange={(e) => { setFilterBuilding(e.target.value); setPage(1); }}>
            <option value="">كل العمارات</option>
            {filterBuildings.map((b) => <option key={b.id} value={b.id}>{buildingLabel(b)}</option>)}
          </select>
        )}
        <select className="select select-sm w-44" aria-label="الملكية" value={filterOwnership}
          onChange={(e) => changeOwnershipFilter(e.target.value)}>
          <option value="">كل الملكيات</option>
          <option value="pending">بانتظار التحقق</option>
        </select>
        <SortByUpdated value={sortDir} onChange={(dir) => { setSortDir(dir); setPage(1); }} />
        <button className="btn btn-primary btn-sm" onClick={openCreate} disabled={opening}>
          <Plus size={16} /> إضافة وحدة
        </button>
      </PageHeader>

      <TablePanel loading={loading} empty={units.length === 0}
        emptyTitle={filterOwnership === "pending" ? "لا توجد طلبات ملكية بانتظار التحقق" : "لا توجد وحدات"}
        emptyHint={filterOwnership === "pending"
          ? "عندما يربط عميل وحدة بحسابه ستظهر هنا للموافقة أو الرفض."
          : "غيّر المشروع أو العمارة، أو أضف وحدة جديدة."}
        footer={<Pagination page={page} totalPages={totalPages} count={count} pageSize={PAGE_SIZE} onChange={setPage} />}>
        <table className="data-table">
          <thead>
            <tr>
              <th className="cell-index">#</th>
              <th>الوحدة</th><th>الطابق</th><th>النوع</th><th>المساحة (م²)</th><th>السعر (ريال)</th><th>الحالة</th><th>الملكية</th><th>آخر تحديث</th>
              <th><span className="sr-only">إجراءات</span></th>
            </tr>
          </thead>
          <tbody>
            {units.map((u, index) => (
              <tr key={u.id} {...rowClick(() => setViewing(u))}>
                <td className="cell-index">{rowNumber(index, page)}</td>
                <td className="cell-nowrap">
                  <span className="cell-title">وحدة <bdi>{u.number}</bdi></span>
                  <span className="cell-sub">{buildingLabel(buildingById[u.building])}</span>
                </td>
                <td>{u.floor ?? "—"}</td>
                <td>{UNIT_TYPE_LABEL[u.unit_type] || u.unit_type || "—"}</td>
                <td><bdi>{formatNumber(u.area)}</bdi></td>
                <td className="font-semibold"><bdi>{formatNumber(u.price)}</bdi></td>
                <td><Status tone={UNIT_STATUS_TONE[u.status]}>{UNIT_STATUS_LABEL[u.status] || u.status}</Status></td>
                <td className="cell-nowrap">
                  {!u.owner ? (
                    <span className="cell-muted">—</span>
                  ) : u.owner_verified_at ? (
                    <Status tone="success">مرتبط وموثّق</Status>
                  ) : (
                    <div className="flex items-center gap-2">
                      <Status tone="warning">بانتظار التحقق</Status>
                      <OwnershipActions unitId={u.id} name={`الوحدة ${u.number}`} onDone={load} />
                    </div>
                  )}
                </td>
                <td className="cell-muted cell-nowrap">{formatDateTime(u.updated_at)}</td>
                <td className="cell-actions">
                  <RowActions name={`الوحدة ${u.number}`} disabled={opening} onView={() => setViewing(u)} onEdit={() => openEdit(u)}
                    onDelete={() => { setDeleting(u); deleteModalRef.current?.showModal(); }} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TablePanel>

      {/* Form Modal */}
      <dialog ref={formModalRef} className="modal">
        <div className="modal-box max-w-lg">
          <h3 className="font-bold text-lg mb-4">{editing ? "تعديل الوحدة" : "إضافة وحدة"}</h3>
          {editing && (
            <div className="text-xs text-base-content/60 mb-3 space-y-1">
              <p>قابل للتعديل عبر الحفظ: العمارة، الرقم، الطابق، النوع، المساحة، السعر، الغرف، الحالة.</p>
              <p>للقراءة فقط (الـ API يتجاهلها إن أُرسلت): الموقع، تواريخ الإنشاء/التحديث، التحقق من الملكية — تُدار بأزرار تحقق/رفض.</p>
              {editing.updated_at && (
                <p>آخر تحديث: <span className="cell-nowrap">{formatDateTime(editing.updated_at)}</span></p>
              )}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-3">
            <fieldset className="fieldset">
              <label className="label">العمارة *</label>
              <select className="select select-bordered w-full" required value={form.building} onChange={set("building")}>
                <option value="">اختر عمارة</option>
                {buildings.map((b) => <option key={b.id} value={b.id}>{buildingLabel(b)}</option>)}
              </select>
            </fieldset>
            <div className="grid grid-cols-2 gap-3">
              <fieldset className="fieldset">
                <label className="label">رقم الوحدة *</label>
                <input className="input input-bordered w-full" required value={form.number} onChange={set("number")} dir="ltr" />
              </fieldset>
              <fieldset className="fieldset">
                <label className="label">الطابق</label>
                <input type="number" min="0" className="input input-bordered w-full" value={form.floor}
                  onChange={(e) => setForm((f) => ({ ...f, floor: e.target.value }))} dir="ltr" />
              </fieldset>
              <fieldset className="fieldset">
                <label className="label">النوع</label>
                <select className="select select-bordered w-full" value={form.unit_type} onChange={set("unit_type")}>
                  {UNIT_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </fieldset>
              <fieldset className="fieldset">
                <label className="label">الحالة</label>
                <select className="select select-bordered w-full" value={form.status} onChange={set("status")}>
                  {UNIT_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </select>
                <p className="text-xs text-base-content/70">
                  تظهر الوحدة للعملاء في التطبيق لربطها بحساباتهم فقط إذا كانت حالتها «مباعة» وليس لها مالك.
                  <br />
                  <bdi dir="ltr">Customers can only find and claim this unit in the app when its status is "Sold" and it has no owner.</bdi>
                </p>
              </fieldset>
              <fieldset className="fieldset">
                <label className="label">المساحة (م²)</label>
                <input type="number" min="0" step="0.01" className="input input-bordered w-full" value={form.area} onChange={set("area")} dir="ltr" />
              </fieldset>
              <fieldset className="fieldset">
                <label className="label">السعر (ريال)</label>
                <input type="number" min="0" step="0.01" className="input input-bordered w-full" value={form.price} onChange={set("price")} dir="ltr" />
              </fieldset>
              <fieldset className="fieldset">
                <label className="label">غرف النوم</label>
                <input type="number" min="0" className="input input-bordered w-full" value={form.bedrooms}
                  onChange={(e) => setForm((f) => ({ ...f, bedrooms: e.target.value }))} dir="ltr" />
              </fieldset>
              <fieldset className="fieldset">
                <label className="label">دورات المياه</label>
                <input type="number" min="0" className="input input-bordered w-full" value={form.bathrooms}
                  onChange={(e) => setForm((f) => ({ ...f, bathrooms: e.target.value }))} dir="ltr" />
              </fieldset>
            </div>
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
          <h3 className="font-bold text-lg">حذف الوحدة</h3>
          <p className="py-3">هل أنت متأكد من حذف الوحدة <strong>{deleting?.number}</strong>؟</p>
          <div className="modal-action">
            <form method="dialog"><button className="btn btn-ghost">إلغاء</button></form>
            <button className="btn btn-error" onClick={handleDelete} disabled={submitting}>
              {submitting ? <span className="loading loading-spinner loading-sm" /> : "حذف"}
            </button>
          </div>
        </div>
        <form method="dialog" className="modal-backdrop"><button>close</button></form>
      </dialog>

      <UnitDetails record={viewing} placeOf={placeOf} onClose={() => setViewing(null)} />
    </div>
  );
}
