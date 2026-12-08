// src/layouts/ProtectedRoute.jsx
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import AccessDenied from "../pages/AccessDenied";

export const ProtectedRoute = ({ allowedRoles }) => {
  const token = localStorage.getItem("token");
  const { user, loading } = useAuth();

  if (!token) {
    return <Navigate to="/" replace />;
  }

  if (loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-slate-50 font-black text-slate-300 animate-pulse uppercase tracking-widest">
        Verificando permissões...
      </div>
    );
  }

  // Se o usuário estiver carregado mas não tiver userType definido, bloqueia por segurança
  const effectiveRole = user?.userType;

  if (Array.isArray(allowedRoles) && allowedRoles.length > 0) {
    if (!effectiveRole || !allowedRoles.includes(effectiveRole)) {
      return <AccessDenied />;
    }
  }

  return <Outlet />;
};