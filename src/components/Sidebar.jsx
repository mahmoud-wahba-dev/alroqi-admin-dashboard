import { NavLink } from "react-router-dom";
import { Home, Settings } from "lucide-react";

// Menu items live in an array: to add a page, add one line here.
const menuItems = [
  { to: "/", label: "Homepage", icon: Home },
  { to: "/settings", label: "Settings", icon: Settings },
];

function Sidebar() {
  return (
    <div className="drawer-side is-drawer-close:overflow-visible">
      <label
        htmlFor="dashboard-drawer"
        aria-label="close sidebar"
        className="drawer-overlay"
      ></label>

      <div className="flex min-h-full flex-col items-start bg-base-200 is-drawer-close:w-14 is-drawer-open:w-64">
        <ul className="menu w-full grow">
          {menuItems.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                end={to === "/"}
                className={({ isActive }) =>
                  `is-drawer-close:tooltip is-drawer-close:tooltip-right ${
                    isActive ? "menu-active" : ""
                  }`
                }
                data-tip={label}
              >
                <Icon size={16} />
                <span className="is-drawer-close:hidden">{label}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default Sidebar;
