import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Wrench, Building2, Users, ArrowLeft, BadgeCheck, ReceiptText } from "lucide-react";
import { getAdminRequests, getAllAdminRequests } from "../services/maintenanceService.js";
import { getUnits } from "../services/propertiesService.js";
import { toastError } from "../utils/toastError.js";
import TablePanel from "../components/ui/TablePanel.jsx";
import Status from "../components/ui/Status.jsx";
import SortByUpdated from "../components/ui/SortByUpdated.jsx";
import { formatDateTime, rowNumber } from "../utils/format.js";
import { REQUEST_STATUS, NEEDS_QUOTE_TAB, needsNewQuote } from "../utils/requestStatus.js";
import { orderingParam, sortByUpdatedAt } from "../utils/sortByUpdated.js";

const STAT_STATUSES = [
  { key: "submitted", label: "مُرسل" },
  { key: "quoted", label: "ينتظر الموافقة" },
  { key: "in_progress", label: "جارٍ التنفيذ" },
  { key: "completed", label: "مكتمل" },
];

const QUICK_LINKS = [
  { to: "/maintenance", label: "طلبات الصيانة", desc: "مراجعة وإدارة الطلبات", icon: Wrench },
  { to: "/projects", label: "المشاريع", desc: "إدارة المشاريع والوحدات", icon: Building2 },
  { to: "/users?verified=pending", label: "المستخدمون", desc: "التحقق من ملكية الوحدات", icon: Users },
];

export default function Home() {
  const [counts, setCounts] = useState({});
  const [pendingOwnership, setPendingOwnership] = useState(null);
  const [needsQuote, setNeedsQuote] = useState(null);
  const [recent, setRecent] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sortDir, setSortDir] = useState("desc");

  useEffect(() => {
    async function loadCounts() {
      const fetches = await Promise.allSettled([
        ...STAT_STATUSES.map((s) =>
          getAdminRequests({ status: s.key, page_size: 1 }).then((d) => ({
            key: s.key,
            count: d?.count ?? 0,
          }))
        ),
        getUnits({ ownership: "pending", page_size: 1 }).then((d) => ({
          key: "pending_ownership",
          count: d?.count ?? 0,
        })),
        // No API filter for this: count the reviewed requests whose last quote was rejected.
        getAllAdminRequests({ status: "reviewed" }).then((all) => ({
          key: "needs_quote",
          count: all.filter(needsNewQuote).length,
        })),
      ]);
      const countMap = {};
      let pendingCount = 0;
      let needsQuoteCount = 0;
      fetches.forEach((r) => {
        if (r.status === "fulfilled") {
          if (r.value.key === "pending_ownership") pendingCount = r.value.count;
          else if (r.value.key === "needs_quote") needsQuoteCount = r.value.count;
          else countMap[r.value.key] = r.value.count;
        } else toastError(r.reason);
      });
      setPendingOwnership(pendingCount);
      setNeedsQuote(needsQuoteCount);
      setCounts(countMap);
    }
    loadCounts();
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getAdminRequests({ page_size: 5, ordering: orderingParam(sortDir) })
      .then((recentData) => {
        if (!cancelled) setRecent(sortByUpdatedAt(recentData?.results ?? [], sortDir));
      })
      .catch((err) => {
        if (!cancelled) toastError(err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [sortDir]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">لوحة التحكم</h1>
        <p className="text-base-content/70 text-sm mt-1">مرحباً بك في لوحة إدارة الرقي</p>
      </div>

      {/* Request counts, in one band */}
      <dl className="panel grid grid-cols-2 gap-px !bg-base-300 lg:grid-cols-4">
        {STAT_STATUSES.map((s) => (
          <div key={s.key} className="bg-base-100 px-5 py-4">
            <dt>
              <Status tone={REQUEST_STATUS[s.key].tone}>{s.label}</Status>
            </dt>
            <dd className="mt-2 text-3xl font-bold tabular-nums">
              {loading ? <div className="skeleton h-9 w-12" /> : (counts[s.key] ?? "—")}
            </dd>
          </div>
        ))}
      </dl>

      <Link
        to="/users?verified=pending"
        className="panel flex items-center gap-4 px-5 py-4 transition-colors hover:bg-base-200"
      >
        <BadgeCheck size={22} className="shrink-0 text-accent" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Status tone="warning">بانتظار التحقق من الملكية</Status>
          </div>
          <p className="mt-1 text-xs text-base-content/70">وحدات مرتبطة بحسابات وتنتظر موافقتك</p>
        </div>
        <span className="text-3xl font-bold tabular-nums">
          {pendingOwnership == null ? <span className="skeleton inline-block h-9 w-10" /> : pendingOwnership}
        </span>
        <ArrowLeft size={15} className="shrink-0 text-base-content/50" />
      </Link>

      <Link
        to={`/maintenance?tab=${NEEDS_QUOTE_TAB}`}
        className="panel flex items-center gap-4 px-5 py-4 transition-colors hover:bg-base-200"
      >
        <ReceiptText size={22} className="shrink-0 text-accent" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Status tone="warning">يحتاج عرض سعر جديد</Status>
          </div>
          <p className="mt-1 text-xs text-base-content/70">طلبات رفض فيها العميل آخر عرض سعر</p>
        </div>
        <span className="text-3xl font-bold tabular-nums">
          {needsQuote == null ? <span className="skeleton inline-block h-9 w-10" /> : needsQuote}
        </span>
        <ArrowLeft size={15} className="shrink-0 text-base-content/50" />
      </Link>

      {/* Quick links */}
      <nav aria-label="روابط سريعة" className="panel grid grid-cols-1 gap-px !bg-base-300 sm:grid-cols-3">
        {QUICK_LINKS.map((item) => (
          <Link key={item.to} to={item.to} className="group flex items-center gap-3 bg-base-100 px-5 py-3.5 transition-colors hover:bg-base-200">
            <item.icon size={18} className="shrink-0 text-accent" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">{item.label}</span>
              <span className="block truncate text-xs text-base-content/70">{item.desc}</span>
            </span>
            <ArrowLeft size={15} className="shrink-0 text-base-content/50 transition-transform group-hover:-translate-x-0.5" />
          </Link>
        ))}
      </nav>

      {/* Recent requests */}
      <section className="!py-0">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">أحدث الطلبات</h2>
          <div className="flex flex-wrap items-center gap-2">
            <SortByUpdated value={sortDir} onChange={setSortDir} />
            <Link to="/maintenance" className="btn btn-ghost btn-sm">عرض الكل</Link>
          </div>
        </div>
        <TablePanel loading={loading} empty={recent.length === 0} emptyTitle="لا توجد طلبات حتى الآن">
          <table className="data-table">
            <thead>
              <tr><th className="cell-index">#</th><th>الطلب</th><th>الوحدة</th><th>الحالة</th><th>آخر تحديث</th></tr>
            </thead>
            <tbody>
              {recent.map((r, index) => (
                <tr key={r.id}>
                  <td className="cell-index">{rowNumber(index)}</td>
                  <td className="max-w-80">
                    <Link to={`/maintenance/${r.id}`} className="cell-title truncate"><bdi>{r.title}</bdi></Link>
                    <span className="cell-sub"><bdi dir="ltr">{r.reference}</bdi></span>
                  </td>
                  <td className="cell-nowrap">{r.unit_label || "—"}</td>
                  <td><Status tone={REQUEST_STATUS[r.status]?.tone}>{REQUEST_STATUS[r.status]?.label || r.status}</Status></td>
                  <td className="cell-muted cell-nowrap">{formatDateTime(r.updated_at || r.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </TablePanel>
      </section>
    </div>
  );
}
