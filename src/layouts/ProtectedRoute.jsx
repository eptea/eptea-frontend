// src/layouts/ProtectedRoute.jsx
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export const ProtectedRoute = ({ allowedRoles }) => {
  const token = localStorage.getItem("token");
  const { user, loading } = useAuth();

  if (!token) {
    return <Navigate to="/" replace />;
  }

  if (loading) {
    return null;
  }

  if (allowedRoles && user?.userType && !allowedRoles.includes(user.userType)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
};