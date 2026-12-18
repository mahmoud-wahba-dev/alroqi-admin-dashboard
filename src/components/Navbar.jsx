import { useLocation } from "react-router-dom";
import { Menu } from "lucide-react";
import ProfileMenu from "./ProfileMenu.jsx";
import { pageTitle } from "../config/nav.js";

function Navbar() {
  const { pathname } = useLocation();

  return (
    <header className="navbar sticky top-0 z-10 min-h-16 w-full gap-3 border-b border-base-300 bg-base-100/95 px-3 backdrop-blur md:px-6">
      <label
        htmlFor="dashboard-drawer"
        aria-label="فتح القائمة الجانبية أو طيّها"
        className="btn btn-square btn-ghost btn-sm drawer-button border border-base-300"
      >
        <Menu size={17} />
      </label>
      <p className="flex-1 truncate text-lg font-bold">{pageTitle(pathname)}</p>
      <ProfileMenu placement="navbar" />
    </header>
  );
}

export default Navbar;
