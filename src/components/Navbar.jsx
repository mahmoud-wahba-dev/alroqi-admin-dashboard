import { PanelLeft } from "lucide-react";
import ProfileMenu from "./ProfileMenu.jsx";

function Navbar() {
  return (
    <nav className="navbar sticky top-0 z-10 w-full gap-2 border-b border-base-300 bg-base-100 px-3 md:px-5">
      <label
        htmlFor="dashboard-drawer"
        aria-label="فتح القائمة الجانبية"
        className="btn btn-square btn-ghost drawer-button"
      >
        <PanelLeft size={16} />
      </label>
      <div className="flex-1 px-2 font-semibold">لوحة التحكم</div>
      <ProfileMenu placement="navbar" />
    </nav>
  );
}

export default Navbar;
