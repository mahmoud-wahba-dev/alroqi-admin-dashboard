import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Search, ChevronLeft } from "lucide-react";
import { getAdminRequests, getAllAdminRequests, getAllAdminCategories } from "../services/maintenanceService.js";
import { getAllProjects } from "../services/propertiesService.js";
import { getAllTechnicians } from "../services/techniciansService.js";
import { toastError } from "../utils/toastError.js";
import RequestDetails from "../components/details/RequestDetails.jsx";
import Pagination, { PAGE_SIZE } from "../components/ui/Pagination.jsx";
import PageHeader from "../components/ui/PageHeader.jsx";
import TablePanel from "../components/ui/TablePanel.jsx";
import RowActions from "../components/ui/RowActions.jsx";
import Status from "../components/ui/Status.jsx";
import SortByUpdated from "../components/ui/SortByUpdated.jsx";
import { formatDateTime, rowNumber } from "../utils/format.js";
import { REQUEST_STATUS, NEEDS_QUOTE_TAB, needsNewQuote, technicianName } from "../utils/requestStatus.js";
import { rowClick } from "../utils/rowClick.js";
import { orderingParam, sortByUpdatedAt } from "../utils/sortByUpdated.js";

const TABS = [
  { key: "", label: "الكل" },
  { key: NEEDS_QUOTE_TAB, label: "يحتاج عرض جديد" },
  { key: "submitted", label: "مُرسل" },
  { key: "reviewed", label: "قيد المراجعة" },
  { key: "quoted", label: "ينتظر الموافقة" },
  { key: "rejected", label: "مرفوض" },
  { key: "accepted", label: "تمت الموافقة" },
  { key: "scheduled", label: "مجدول" },
  { key: "in_progress", label: "جارٍ التنفيذ" },
  { key: "completed", label: "مكتمل" },
  { key: "cancelled", label: "ملغى" },
];

const PRIORITIES = [
  { key: "normal", label: "عادي" },
  { key: "urgent", label: "عاجل" },
];

const SLOTS = [
  { key: "morning", label: "صباحي (9–1)" },
  { key: "evening", label: "مسائي (4–8)" },
];

export default function Maintenance() {
  // The tab and the technician live in the URL, so other pages can link here.
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = TABS.some((t) => t.key === searchParams.get("tab")) ? searchParams.get("tab") : "";
  const technician = searchParams.get("technician") ?? "";
  const category = searchParams.get("category") ?? "";
  const project = searchParams.get("project") ?? "";
  const slot = SLOTS.some((s) => s.key === searchParams.get("preferred_slot")) ? searchParams.get("preferred_slot") : "";
  const priority = PRIORITIES.some((p) => p.key === searchParams.get("priority")) ? searchParams.get("priority") : "";

  const [requests, setRequests] = useState([]);
  const [viewing, setViewing] = useState(null);
  const [meta, setMeta] = useState({});
  const [loading, setLoading] = useState(true);
  const [technicians, setTechnicians] = useState([]);
  const [categories, setCategories] = useState([]);
  const [projects, setProjects] = useState([]);
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const [sortDir, setSortDir] = useState("desc");

  useEffect(() => {
    getAllTechnicians().then(setTechnicians).catch(toastError);
    getAllAdminCategories().then(setCategories).catch(toastError);
    getAllProjects().then(setProjects).catch(toastError);
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    const filters = {
      ...(priority ? { priority } : {}),
      ...(search ? { search } : {}),
      ...(technician ? { technician } : {}),
      ...(category ? { category } : {}),
      ...(project ? { project } : {}),
      ...(slot ? { preferred_slot: slot } : {}),
      ordering: orderingParam(sortDir),
    };

    const loadPage =
      activeTab === NEEDS_QUOTE_TAB
        ? Promise.all([
          getAllAdminRequests({ ...filters, status: "reviewed" }),
          getAllAdminRequests({ ...filters, status: "rejected" }),
        ]).then(([reviewed, rejected]) => {
          const all = [...(reviewed ?? []), ...(rejected ?? [])];
          const matching = sortByUpdatedAt(all.filter(needsNewQuote), sortDir);
          return {
            results: matching.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
            count: matching.length,
            total_pages: Math.max(1, Math.ceil(matching.length / PAGE_SIZE)),
          };
        })
        : getAdminRequests({
          ...filters,
          ...(activeTab ? { status: activeTab } : {}),
          page,
          page_size: PAGE_SIZE,
        }).then((data) => ({ ...data, results: sortByUpdatedAt(data?.results ?? [], sortDir) }));

    loadPage
      .then((data) => {
        if (cancelled) return;
        setRequests(data.results);
        setMeta(data);
      })
      .catch((err) => {
        if (cancelled) return;
        setRequests([]);
        setMeta({});
        toastError(err);
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [activeTab, technician, category, project, slot, priority, search, page, sortDir]);

  function setParam(key, value) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    setSearchParams(next, { replace: true });
    setPage(1);
  }

  function handleSearch(e) {
    e.preventDefault();
    setSearch(searchInput);
    setPage(1);
  }

  const emptyHint =
    activeTab === NEEDS_QUOTE_TAB
      ? "لا توجد طلبات رفض فيها العميل آخر عرض سعر."
      : "لا يوجد ما يطابق الحالة أو البحث الحالي.";

  return (
    <div className="space-y-4">
      <PageHeader title="طلبات الصيانة" subtitle="متابعة طلبات العملاء من الإرسال حتى الإنجاز">
        <select
          className="select select-sm w-44"
          aria-label="الفني"
          value={technician}
          onChange={(e) => setParam("technician", e.target.value)}
        >
          <option value="">كل الفنيين</option>
          <option value="none">بدون فني</option>
          {technicians.map((t) => (
            <option key={t.id} value={t.id}>{technicianName(t)}{t.is_active ? "" : " (غير نشط)"}</option>
          ))}
        </select>
        <select
          className="select select-sm w-40"
          aria-label="الفئة"
          value={category}
          onChange={(e) => setParam("category", e.target.value)}
        >
          <option value="">كل الفئات</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>{c.name_ar || c.name || c.name_en}{c.is_active === false ? " (مخفية)" : ""}</option>
          ))}
        </select>
        <select
          className="select select-sm w-40"
          aria-label="المشروع"
          value={project}
          onChange={(e) => setParam("project", e.target.value)}
        >
          <option value="">كل المشاريع</option>
          {projects.map((p) => (
            <option key={p.id} value={p.id}>{p.name_ar || p.name || p.name_en}</option>
          ))}
        </select>
        <select
          className="select select-sm w-36"
          aria-label="وقت الزيارة المفضل"
          value={slot}
          onChange={(e) => setParam("preferred_slot", e.target.value)}
        >
          <option value="">كل الأوقات</option>
          {SLOTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
        </select>
        <select
          className="select select-sm w-40"
          aria-label="الأولوية"
          value={priority}
          onChange={(e) => setParam("priority", e.target.value)}
        >
          <option value="">كل الأولويات</option>
          {PRIORITIES.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
        </select>
        <form onSubmit={handleSearch}>
          <label className="input input-sm flex w-52 items-center gap-2">
            <Search size={14} className="text-base-content/60" />
            <input
              type="search"
              placeholder="بحث..."
              aria-label="بحث"
              className="grow"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
          </label>
        </form>
        <SortByUpdated value={sortDir} onChange={(dir) => { setSortDir(dir); setPage(1); }} />
      </PageHeader>

      <div className="overflow-x-auto">
        <div role="tablist" aria-label="حالة الطلب" className="seg-tabs">
          {TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={activeTab === t.key}
              className="seg-tab"
              onClick={() => setParam("tab", t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <TablePanel loading={loading} empty={requests.length === 0} emptyTitle="لا توجد طلبات"
        emptyHint={emptyHint}
        footer={<Pagination page={page} totalPages={meta.total_pages} count={meta.count} pageSize={PAGE_SIZE} onChange={setPage} />}>
        <table className="data-table">
          <thead>
            <tr>
              <th className="cell-index">#</th>
              <th>الطلب</th><th>الفئة</th><th>الوحدة</th><th>الفني</th><th>الأولوية</th><th>الحالة</th><th>آخر تحديث</th>
              <th><span className="sr-only">إجراءات</span></th>
            </tr>
          </thead>
          <tbody>
            {requests.map((r, index) => (
              <tr key={r.id} {...rowClick(() => setViewing(r))}>
                <td className="cell-index">{rowNumber(index, page)}</td>
                <td className="max-w-72">
                  <span className="cell-title truncate"><bdi>{r.title}</bdi></span>
                  <span className="cell-sub"><bdi dir="ltr">{r.reference}</bdi></span>
                </td>
                <td>{r.category_detail?.name || "—"}</td>
                <td className="cell-nowrap">{r.unit_label || "—"}</td>
                <td className="cell-nowrap">{r.technician ? technicianName(r.technician) : <span className="cell-muted">—</span>}</td>
                <td>
                  {r.priority === "urgent" ? (
                    <Status tone="danger">عاجل</Status>
                  ) : (
                    <span className="cell-muted">عادي</span>
                  )}
                </td>
                <td>
                  <div className="flex flex-wrap gap-1.5">
                    <Status tone={REQUEST_STATUS[r.status]?.tone}>{REQUEST_STATUS[r.status]?.label || r.status}</Status>
                    {needsNewQuote(r) && <Status tone="warning">عرض جديد</Status>}
                  </div>
                </td>
                <td className="cell-muted cell-nowrap">{formatDateTime(r.updated_at || r.created_at)}</td>
                <td className="cell-actions">
                  <div className="flex justify-end gap-1">
                    <RowActions name={`الطلب ${r.reference}`} onView={() => setViewing(r)} />
                    <Link to={`/maintenance/${r.id}`} className="row-action" data-kind="edit" title="فتح صفحة الطلب" aria-label={`فتح صفحة الطلب ${r.reference}`}>
                      <ChevronLeft size={16} />
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </TablePanel>

      <RequestDetails record={viewing} onClose={() => setViewing(null)} />
    </div>
  );
}
