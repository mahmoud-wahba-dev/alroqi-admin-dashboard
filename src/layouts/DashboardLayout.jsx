import { Outlet } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import Sidebar from "../components/Sidebar.jsx";
import { useSidebarState } from "../utils/useSidebarState.js";

function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useSidebarState();

  return (
    <div className="drawer lg:drawer-open">
      <input
        id="dashboard-drawer"
        type="checkbox"
        className="drawer-toggle"
        checked={sidebarOpen}
        onChange={(e) => setSidebarOpen(e.target.checked)}
      />
      <div className="drawer-content flex min-h-screen min-w-0 flex-col bg-base-200">
        <Navbar />
        <main className="min-w-0 grow p-4 md:p-6">
          <Outlet />
        </main>
      </div>
      <Sidebar />
    </div>
  );
}

export default DashboardLayout;
