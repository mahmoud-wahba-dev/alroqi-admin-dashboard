import { Routes, Route, Navigate } from "react-router-dom";
import DashboardLayout from "./layouts/DashboardLayout.jsx";
import Home from "./pages/Home.jsx";
import Maintenance from "./pages/Maintenance.jsx";
import MaintenanceDetail from "./pages/MaintenanceDetail.jsx";
import MaintenanceCategories from "./pages/MaintenanceCategories.jsx";
import Projects from "./pages/Projects.jsx";
import Buildings from "./pages/Buildings.jsx";
import Units from "./pages/Units.jsx";
import Users from "./pages/Users.jsx";
import FAQ from "./pages/FAQ.jsx";
import Settings from "./pages/Settings.jsx";
import Toaster from "./components/ui/Toaster.jsx";

function App() {
  return (
    <>
      <Toaster />
      <Routes>
        {/* Login and OTP are skipped for now (pages/Login.jsx, pages/OTP.jsx). */}
        <Route index element={<Navigate to="/home" replace />} />
        <Route path="otp" element={<Navigate to="/home" replace />} />
        <Route element={<DashboardLayout />}>
          <Route path="home" element={<Home />} />
          <Route path="maintenance" element={<Maintenance />} />
          <Route path="maintenance/:id" element={<MaintenanceDetail />} />
          <Route path="categories" element={<MaintenanceCategories />} />
          <Route path="projects" element={<Projects />} />
          <Route path="buildings" element={<Buildings />} />
          <Route path="units" element={<Units />} />
          <Route path="users" element={<Users />} />
          <Route path="faq" element={<FAQ />} />
          <Route path="settings" element={<Settings />} />
        </Route>
      </Routes>
    </>
  );
}

export default App;
