import { Routes, Route, Navigate } from "react-router-dom";
import DashboardLayout from "./layouts/DashboardLayout.jsx";
import { RequireAuth, GuestOnly } from "./components/RouteGuards.jsx";
import Login from "./pages/Login.jsx";
import Setup from "./pages/Setup.jsx";
import Home from "./pages/Home.jsx";
import Maintenance from "./pages/Maintenance.jsx";
import MaintenanceDetail from "./pages/MaintenanceDetail.jsx";
import MaintenanceCategories from "./pages/MaintenanceCategories.jsx";
import Technicians from "./pages/Technicians.jsx";
import Projects from "./pages/Projects.jsx";
import Buildings from "./pages/Buildings.jsx";
import Units from "./pages/Units.jsx";
import Users from "./pages/Users.jsx";
import FAQ from "./pages/FAQ.jsx";
import Settings from "./pages/Settings.jsx";
import NotFound from "./pages/NotFound.jsx";
import Toaster from "./components/ui/Toaster.jsx";

function App() {
  return (
    <>
      <Toaster />
      <Routes>
        <Route element={<GuestOnly />}>
          <Route index element={<Login />} />
        </Route>
        {/* Works with or without a session: the link is the credential */}
        <Route path="setup" element={<Setup />} />
        {/* The SMS code page is gone; old bookmarks go to the login page */}
        <Route path="otp" element={<Navigate to="/" replace />} />
        <Route element={<RequireAuth />}>
          <Route element={<DashboardLayout />}>
            <Route path="home" element={<Home />} />
            <Route path="maintenance" element={<Maintenance />} />
            <Route path="maintenance/:id" element={<MaintenanceDetail />} />
            <Route path="categories" element={<MaintenanceCategories />} />
            <Route path="technicians" element={<Technicians />} />
            <Route path="projects" element={<Projects />} />
            <Route path="buildings" element={<Buildings />} />
            <Route path="units" element={<Units />} />
            <Route path="users" element={<Users />} />
            <Route path="faq" element={<FAQ />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}

export default App;
