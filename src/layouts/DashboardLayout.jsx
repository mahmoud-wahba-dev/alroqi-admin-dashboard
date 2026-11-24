import { Outlet } from "react-router-dom";
import Navbar from "../components/Navbar.jsx";
import Sidebar from "../components/Sidebar.jsx";

// The frame of the dashboard. It never changes between pages.
function DashboardLayout() {
  return (
    <div className="drawer lg:drawer-open">
      {/* Hidden checkbox: the Navbar button toggles it to open/close the sidebar */}
      <input id="dashboard-drawer" type="checkbox" className="drawer-toggle" />

      <div className="drawer-content">
        <Navbar />
        <main className="p-4">
          {/* The current page (Home, Settings, ...) is rendered here */}
          <Outlet />
        </main>
      </div>

      <Sidebar />
    </div>
  );
}

export default DashboardLayout;
