import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Wrench, CircleCheck, Banknote, Users, RefreshCw, ArrowLeft,
  BadgePercent, ChevronLeft, Receipt, MessageCircleReply, Timer,
} from "lucide-react";
import { getAdminRequests } from "../services/maintenanceService.js";
import { useDashboardStats } from "../utils/dashboardStatsCache.js";
import { toastError } from "../utils/toastError.js";
import RequestDetails from "../components/details/RequestDetails.jsx";
import StatCard from "../components/ui/StatCard.jsx";
import ChartCard, { LegendItem } from "../components/ui/ChartCard.jsx";
import TablePanel from "../components/ui/TablePanel.jsx";
import RowActions from "../components/ui/RowActions.jsx";
import Status from "../components/ui/Status.jsx";
import SortByUpdated from "../components/ui/SortByUpdated.jsx";
import TimeChart from "../components/charts/TimeChart.jsx";
import { monthAxisLabel, monthFullLabel, dayAxisLabel, dayShortLabel, dayFullLabel } from "../components/charts/chartUtils.js";
import { formatDateTime, formatNumber, rowNumber } from "../utils/format.js";
import { REQUEST_STATUS } from "../utils/requestStatus.js";
import { rowClick } from "../utils/rowClick.js";
import { orderingParam, sortByUpdatedAt } from "../utils/sortByUpdated.js";

const CHART_1 = "var(--chart-1)";
const CHART_2 = "var(--chart-2)";
const CHART_MUTED = "var(--chart-muted)";

// What staff should act on, each linked to the list that holds it.
const TODO = [
  { key: "to_review", label: "طلبات جديدة", hint: "بانتظار المراجعة", to: "/maintenance?tab=submitted" },
  { key: "to_quote", label: "بانتظار عرض السعر", hint: "قيد المراجعة", to: "/maintenance?tab=reviewed" },
  { key: "to_schedule", label: "بانتظار الجدولة", hint: "وافق العميل على السعر", to: "/maintenance?tab=accepted" },
  { key: "needs_technician", label: "بلا فني", hint: "عمل متفق عليه دون فني نشط", to: "/maintenance?technician=none" },
  { key: "claims_to_verify", label: "ملكيات للتحقق", hint: "وحدات ربطها عملاء بحساباتهم", to: "/users?verified=pending" },
  { key: "urgent_open", label: "عاجلة مفتوحة", hint: "طلبات بأولوية عاجلة", to: "/maintenance?priority=urgent", urgent: true },
];

const SAR = "ر.س";

/** Hours as hours under two days, otherwise as days. */
function formatDuration(hours) {
  if (hours == null) return "—";
  if (hours < 48) return `${formatNumber(Math.round(hours * 10) / 10)} ساعة`;
  return `${formatNumber(Math.round((hours / 24) * 10) / 10)} يوم`;
}

/** Four service numbers that have no trend in the payload, so no chart. */
function PerformanceCard({ money, requests, loading }) {
  const rows = [
    {
      icon: BadgePercent,
      tone: "success",
      label: "قبول عروض الأسعار",
      value: money?.acceptance_rate == null ? "—" : `${formatNumber(money.acceptance_rate)}%`,
    },
    { icon: Receipt, tone: "primary", label: "متوسط قيمة الطلب", value: `${formatNumber(money?.avg_completed_value)} ${SAR}` },
    { icon: MessageCircleReply, tone: "info", label: "متوسط أول رد", value: formatDuration(requests?.avg_first_response_hours) },
    { icon: Timer, tone: "navy", label: "متوسط مدة الإنجاز", value: formatDuration(requests?.avg_completion_hours) },
  ];
  return (
    <ChartCard title="مؤشرات الأداء" subtitle="عروض الأسعار وسرعة الخدمة" loading={loading}>
      <dl className="-my-2">
        {rows.map(({ icon: Icon, tone, label, value }) => (
          <div key={label} className="flex items-center justify-between gap-3 border-b border-(--rule) py-3 last:border-0">
            <dt className="flex min-w-0 items-center gap-3 text-sm text-base-content/75">
              <span className="icon-chip" data-size="sm" data-tone={tone} aria-hidden="true">
                <Icon size={16} />
              </span>
              {label}
            </dt>
            <dd className="text-sm font-bold whitespace-nowrap">{value}</dd>
          </div>
        ))}
      </dl>
    </ChartCard>
  );
}

function TodoBanner({ todo, loading }) {
  const total = TODO.reduce((sum, item) => sum + (todo?.[item.key] ?? 0), 0);
  return (
    <section className="todo-banner" aria-labelledby="todo-title">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="todo-title" className="text-lg font-bold">مهام بانتظارك</h2>
          <p className="todo-banner__lede mt-0.5">
            {loading ? "جارٍ التحميل…" : total ? `${formatNumber(total)} عنصراً يحتاج إجراءً منك` : "لا توجد مهام معلّقة الآن"}
          </p>
        </div>
        <Link to="/maintenance" className="btn btn-sm border-0 bg-white/12 text-white hover:bg-white/20">
          كل الطلبات <ArrowLeft size={15} aria-hidden="true" />
        </Link>
      </div>
      <ul className="grid gap-2.5 @lg:grid-cols-2 @3xl:grid-cols-3 @6xl:grid-cols-6">
        {TODO.map((item) => {
          const count = todo?.[item.key] ?? 0;
          return (
            <li key={item.key} className="min-w-0">
              <Link
                to={item.to}
                className="todo-chip h-full"
                data-urgent={(item.urgent && count > 0) || undefined}
                data-empty={(!loading && count === 0) || undefined}
              >
                <span className="todo-chip__count">
                  {loading ? <span className="skeleton block h-6 w-6 bg-white/20" /> : formatNumber(count)}
                </span>
                <span className="todo-chip__label">
                  {item.label}
                  <span className="todo-chip__hint">{item.hint}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function StatsError({ error, onRetry }) {
  return (
    <div role="alert" className="surface flex flex-wrap items-center justify-between gap-3 px-5 py-4">
      <div>
        <p className="font-semibold">تعذر تحميل الإحصائيات</p>
        <p className="mt-0.5 text-sm text-base-content/70">{error?.message}</p>
      </div>
      <button type="button" className="btn btn-sm" onClick={onRetry}>
        <RefreshCw size={15} aria-hidden="true" /> إعادة المحاولة
      </button>
    </div>
  );
}

function RecentRequests() {
  const [recent, setRecent] = useState([]);
  const [viewing, setViewing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sortDir, setSortDir] = useState("desc");

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    getAdminRequests({ page_size: 5, ordering: orderingParam(sortDir) })
      .then((data) => {
        if (!cancelled) setRecent(sortByUpdatedAt(data?.results ?? [], sortDir));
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
    <section aria-labelledby="recent-title" className="!py-0">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 id="recent-title" className="text-base font-bold">أحدث الطلبات</h2>
        <div className="flex flex-wrap items-center gap-2">
          <SortByUpdated value={sortDir} onChange={setSortDir} />
          <Link to="/maintenance" className="btn btn-ghost btn-sm">عرض الكل</Link>
        </div>
      </div>
      <TablePanel loading={loading} empty={recent.length === 0} emptyTitle="لا توجد طلبات حتى الآن" emptyIcon={Wrench}>
        <table className="data-table">
          <thead>
            <tr><th className="cell-index">#</th><th>الطلب</th><th>الوحدة</th><th>الحالة</th><th>آخر تحديث</th><th><span className="sr-only">إجراءات</span></th></tr>
          </thead>
          <tbody>
            {recent.map((r, index) => (
              <tr key={r.id} {...rowClick(() => setViewing(r))}>
                <td className="cell-index">{rowNumber(index)}</td>
                <td className="max-w-80">
                  <span className="cell-title truncate"><bdi>{r.title}</bdi></span>
                  <span className="cell-sub"><bdi dir="ltr">{r.reference}</bdi></span>
                </td>
                <td className="cell-nowrap">{r.unit_label || "—"}</td>
                <td><Status tone={REQUEST_STATUS[r.status]?.tone}>{REQUEST_STATUS[r.status]?.label || r.status}</Status></td>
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
    </section>
  );
}

export default function Home() {
  const { stats, error, loading: statsLoading, retry } = useDashboardStats();
  const loading = statsLoading && !stats;
  const failed = !stats && error;

  const requests = stats?.requests;
  const money = stats?.money;
  const customers = stats?.customers;
  const todo = stats?.todo;

  const monthly = requests?.monthly ?? [];
  const daily = requests?.daily ?? [];
  const months = monthly.map((m) => ({ key: m.month, axisLabel: monthAxisLabel(m.month), fullLabel: monthFullLabel(m.month) }));
  const days = daily.map((d) => ({
    key: d.date,
    axisLabel: dayAxisLabel(d.date),
    shortLabel: dayShortLabel(d.date),
    fullLabel: dayFullLabel(d.date),
  }));
  const lastMonth = monthly[monthly.length - 1];

  // Columns follow the width beside the sidebar (a container query), not the
  // window, so the four KPI cards stay on one row whether the sidebar is open or not.
  return (
    <div className="@container space-y-5">
      <div>
        <h1 className="text-2xl font-bold">الرئيسية</h1>
        <p className="mt-1 text-sm text-base-content/70">
          نظرة عامة على الطلبات والإيرادات
          {stats?.generated_at && <> · آخر تحديث {formatDateTime(stats.generated_at)}</>}
        </p>
      </div>

      {failed ? (
        <StatsError error={error} onRetry={retry} />
      ) : (
        <>
          <div className="stat-grid grid gap-4 @lg:grid-cols-2 @min-[46rem]:grid-cols-4">
            <StatCard
              title="الطلبات المفتوحة"
              icon={Wrench}
              tone="navy"
              to="/maintenance"
              loading={loading}
              value={formatNumber(requests?.open)}
              unit="طلب"
              caption={`منها ${formatNumber(todo?.urgent_open)} عاجل`}
            />
            <StatCard
              title="مكتملة هذا الشهر"
              icon={CircleCheck}
              tone="success"
              to="/maintenance?tab=completed"
              loading={loading}
              value={formatNumber(requests?.completed_this_month)}
              unit="طلب"
              caption={`${formatNumber(requests?.created_this_month)} طلب جديد هذا الشهر`}
            />
            <StatCard
              title="إيرادات الشهر"
              icon={Banknote}
              tone="primary"
              loading={loading}
              value={formatNumber(money?.revenue_this_month)}
              unit={SAR}
              caption={`الإجمالي ${formatNumber(money?.revenue_total)} ${SAR}`}
            />
            <StatCard
              title="العملاء"
              icon={Users}
              tone="info"
              to="/users"
              loading={loading}
              value={formatNumber(customers?.total)}
              unit="عميل"
              caption={`${formatNumber(customers?.new_this_month)} جديد هذا الشهر`}
            />
          </div>

          <TodoBanner todo={todo} loading={loading} />

          <div className="grid gap-4 @2xl:grid-cols-2 @4xl:grid-cols-3">
            <ChartCard
              className="@4xl:col-span-2"
              title="حركة الطلبات"
              subtitle="آخر 6 أشهر: الجديدة والمكتملة والملغاة"
              loading={loading}
              legend={
                <>
                  <LegendItem color={CHART_1} shape="line">جديدة</LegendItem>
                  <LegendItem color={CHART_2} shape="line">مكتملة</LegendItem>
                  <LegendItem color={CHART_MUTED} shape="line">ملغاة</LegendItem>
                </>
              }
            >
              {lastMonth && (
                <TimeChart
                  kind="line"
                  categories={months}
                  series={[
                    { key: "created", label: "جديدة", color: CHART_1, values: monthly.map((m) => m.created) },
                    { key: "completed", label: "مكتملة", color: CHART_2, values: monthly.map((m) => m.completed) },
                    { key: "cancelled", label: "ملغاة", color: CHART_MUTED, values: monthly.map((m) => m.cancelled), muted: true },
                  ]}
                  endLabels
                  height={250}
                  label={`حركة الطلبات في آخر 6 أشهر. في ${monthFullLabel(lastMonth.month)}: ${lastMonth.created} جديدة و${lastMonth.completed} مكتملة و${lastMonth.cancelled} ملغاة.`}
                  caption="حركة الطلبات في آخر 6 أشهر"
                  categoryHeader="الشهر"
                />
              )}
            </ChartCard>

            <ChartCard
              title="آخر 7 أيام"
              subtitle="الطلبات الجديدة والمكتملة يومياً"
              loading={loading}
              legend={
                <>
                  <LegendItem color={CHART_1}>جديدة</LegendItem>
                  <LegendItem color={CHART_2}>مكتملة</LegendItem>
                </>
              }
            >
              {days.length > 0 && (
                <TimeChart
                  kind="column"
                  height={250}
                  categories={days}
                  series={[
                    { key: "created", label: "جديدة", color: CHART_1, values: daily.map((d) => d.created) },
                    { key: "completed", label: "مكتملة", color: CHART_2, values: daily.map((d) => d.completed) },
                  ]}
                  label={`الطلبات في آخر 7 أيام: ${daily.reduce((s, d) => s + d.created, 0)} جديدة و${daily.reduce((s, d) => s + d.completed, 0)} مكتملة.`}
                  caption="الطلبات الجديدة والمكتملة في آخر 7 أيام"
                  categoryHeader="اليوم"
                />
              )}
            </ChartCard>
          </div>

          <div className="grid gap-4 @2xl:grid-cols-2 @4xl:grid-cols-3">
            <ChartCard
              className="@4xl:col-span-2"
              title="الإيرادات الشهرية"
              subtitle={`سعر العرض المقبول للطلبات المكتملة، آخر 6 أشهر (${SAR})`}
              loading={loading}
            >
              {lastMonth && (
                <TimeChart
                  kind="column"
                  height={220}
                  categories={months}
                  series={[{ key: "revenue", label: "الإيرادات", color: CHART_1, values: monthly.map((m) => Number(m.revenue) || 0) }]}
                  unit={SAR}
                  label={`الإيرادات في آخر 6 أشهر. في ${monthFullLabel(lastMonth.month)}: ${formatNumber(lastMonth.revenue)} ${SAR}.`}
                  caption="الإيرادات الشهرية"
                  categoryHeader="الشهر"
                />
              )}
            </ChartCard>

            <PerformanceCard money={money} requests={requests} loading={loading} />
          </div>
        </>
      )}

      <RecentRequests />
    </div>
  );
}
