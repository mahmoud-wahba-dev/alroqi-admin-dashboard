import { NavLink } from "react-router-dom";
import logo from "../assets/al-ruqi-mark.jpg";
import ProfileMenu from "./ProfileMenu.jsx";
import { NAV_GROUPS } from "../config/nav.js";
import { useMediaQuery } from "../utils/useMediaQuery.js";
import { useDashboardStats } from "../utils/dashboardStatsCache.js";

function NavItem({ to, label, icon: Icon, count, countLabel, veryShort }) {
  const hasCount = count > 0;
  const tip = hasCount ? `${label} (${count})` : label;
  return (
    // The label is hidden in the collapsed rail, so the name is set here.
    <NavLink
      to={to}
      aria-label={hasCount ? `${label}، ${count} ${countLabel}` : label}
      className={({ isActive }) =>
        `${veryShort ? "" : "is-drawer-close:tooltip is-drawer-close:tooltip-left"} ${isActive ? "menu-active" : ""}`
      }
      data-tip={tip}
      title={veryShort ? tip : undefined}
    >
      <Icon size={17} aria-hidden="true" />
      <span className="is-drawer-close:hidden">{label}</span>
      {hasCount && (
        <span className="sidebar-badge" aria-hidden="true">
          {count}
        </span>
      )}
    </NavLink>
  );
}

// The column is exactly one screen tall, so the account stays pinned at the bottom.
function Sidebar() {
  // On very short screens (for example when zoomed in) the menu scrolls, which
  // would clip the CSS tooltips, so the browser's own tooltip is used instead.
  const veryShort = useMediaQuery("(max-height: 500px)");
  const { stats } = useDashboardStats();
  const todo = stats?.todo ?? {};

  return (
    <div className="drawer-side is-drawer-close:overflow-visible z-20">
      <label
        htmlFor="dashboard-drawer"
        aria-label="إغلاق القائمة الجانبية"
        className="drawer-overlay"
      />
      <div className="flex h-dvh flex-col border-e border-base-300 bg-base-100 is-drawer-close:w-16 is-drawer-open:w-68 transition-all duration-200">
        <div className="sidebar-brand flex shrink-0 items-center gap-3 px-4 py-4 is-drawer-close:justify-center is-drawer-close:px-2">
          <img
            src={logo}
            alt="شعار الرقي"
            className="size-10 shrink-0 rounded-xl bg-logo-plate object-contain p-0.5"
          />
          <div className="min-w-0 leading-tight is-drawer-close:hidden">
            <span className="block text-lg font-extrabold">الرقي</span>
            <span className="block text-xs font-medium text-base-content/65">لوحة الإدارة</span>
          </div>
        </div>

        <nav aria-label="القائمة الرئيسية" className="min-h-0 grow flex flex-col">
          <ul className="menu sidebar-nav w-full min-h-0 grow flex-nowrap">
            {NAV_GROUPS.map((group) => [
              group.label && (
                <li key={`heading-${group.label}`} className="menu-title sidebar-heading">
                  {group.label}
                </li>
              ),
              ...group.items.map((item) => (
                <li key={item.to}>
                  <NavItem
                    {...item}
                    count={item.badge ? todo[item.badge] : 0}
                    countLabel={item.badgeLabel}
                    veryShort={veryShort}
                  />
                </li>
              )),
            ])}
          </ul>
        </nav>

        <div className="shrink-0 border-t border-base-300 p-3 is-drawer-close:p-2">
          <ProfileMenu placement="sidebar" />
        </div>
      </div>
    </div>
  );
}

export default Sidebar;
