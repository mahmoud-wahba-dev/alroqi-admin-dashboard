import { Routes, Route } from "react-router-dom";
import DashboardLayout from "./layouts/DashboardLayout.jsx";
import Home from "./pages/Home.jsx";
import Settings from "./pages/Settings.jsx";
import Login from "./pages/Login.jsx";

// App only decides WHICH page shows for WHICH url.
function App() {
  return (
    <Routes>
      <Route index element={<Login />} />

      {/* The layout (navbar + sidebar) stays; the child page fills the <Outlet /> */}
      <Route element={<DashboardLayout />}>
        <Route path="home" element={<Home />} />
        <Route path="settings" element={<Settings />} />
      </Route>
    </Routes>
  );
}

export default App;
