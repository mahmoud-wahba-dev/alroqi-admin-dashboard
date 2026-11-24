import { PanelLeft } from "lucide-react";

function Navbar() {
  return (
    <nav className="navbar w-full bg-base-300">
      <label
        htmlFor="dashboard-drawer"
        aria-label="toggle sidebar"
        className="btn btn-square btn-ghost drawer-button"
      >
        <PanelLeft size={16} />
      </label>
      <div className="px-4">Navbar Title</div>
    </nav>
  );
}

export default Navbar;
