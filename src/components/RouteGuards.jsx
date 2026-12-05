import { Navigate, Outlet } from "react-router-dom";
import { useIsLoggedIn } from "../utils/useIsLoggedIn.js";

// Both guards react to session changes, so an expired session or a logout
// leaves the dashboard right away.

export function RequireAuth() {
  return useIsLoggedIn() ? <Outlet /> : <Navigate to="/" replace />;
}

export function GuestOnly() {
  return useIsLoggedIn() ? <Navigate to="/home" replace /> : <Outlet />;
}
