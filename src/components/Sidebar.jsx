import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Wrench,
  Building2,
  Building,
  Home,
  Users,
  HelpCircle,
  Settings,
  Tag,
} from "lucide-react";
import logo from "../assets/al-ruqi-mark.jpg";
import ProfileMenu from "./ProfileMenu.jsx";
import { useMediaQuery } from "../utils/useMediaQuery.js";

const menuItems = [
  { to: "/home", label: "الرئيسية", icon: LayoutDashboard },
  { to: "/maintenance", label: "طلبات الصيانة", icon: Wrench },
  { to: "/categories", label: "فئات الصيانة", icon: Tag },
  { to: "/projects", label: "المشاريع", icon: Building2 },
  { to: "/buildings", label: "العمارات", icon: Building },
  { to: "/units", label: "الوحدات", icon: Home },
  { to: "/users", label: "المستخدمون", icon: Users },
  { to: "/faq", label: "الأسئلة الشائعة", icon: HelpCircle },
  { to: "/settings", label: "الإعدادات", icon: Settings },
];

// Logout comes back together with the login flow.
// The column is exactly one screen tall, so the account stays pinned at the bottom.
function Sidebar() {
  // On very short screens (for example when zoomed in) the menu scrolls, which
  // would clip the CSS tooltips, so the browser's own tooltip is used instead.
  const veryShort = useMediaQuery("(max-height: 500px)");

  return (
    <div className="drawer-side is-drawer-close:overflow-visible z-20">
      <label
        htmlFor="dashboard-drawer"
        aria-label="close sidebar"
        className="drawer-overlay"
      />
      <div className="flex h-dvh flex-col bg-base-200 is-drawer-close:w-14 is-drawer-open:w-64 transition-all duration-200">
        {/* Logo area */}
        <div className="sidebar-brand flex shrink-0 items-center gap-3 px-4 py-5 border-b border-base-300 is-drawer-close:justify-center is-drawer-close:px-2">
          <img
            src={logo}
            alt="شعار الرقي"
            className="size-10 shrink-0 rounded-lg bg-logo-plate object-contain p-0.5"
          />
          <span className="font-bold text-lg is-drawer-close:hidden">الرقي</span>
        </div>

        {/* Nav items */}
        <ul className="menu sidebar-nav w-full min-h-0 grow flex-nowrap">
          {menuItems.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                className={({ isActive }) =>
                  `gap-3 ${veryShort ? "" : "is-drawer-close:tooltip is-drawer-close:tooltip-left"} ${
                    isActive ? "menu-active" : ""
                  }`
                }
                data-tip={label}
                title={veryShort ? label : undefined}
              >
                <Icon size={16} />
                <span className="is-drawer-close:hidden">{label}</span>
              </NavLink>
            </li>
          ))}
        </ul>

        <div className="shrink-0 border-t border-base-300 p-2">
          <ProfileMenu placement="sidebar" />
        </div>
      </div>
    </div>
  );
}

export default Sidebar;
