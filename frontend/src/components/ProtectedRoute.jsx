// =====================================================================
// PROTECTED ROUTE — Restringe el acceso a rutas segun autenticacion y rol
// Implementa RF-003 (acceso por rol) y RF-014 (cada rol ve lo suyo).
// =====================================================================

import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children, rol }) {
  const { usuario, cargando } = useAuth();
  const location = useLocation();

  if (cargando) {
    return (
      <div className="h-screen flex items-center justify-center bg-ink-900">
        <div className="text-ink-200">Cargando...</div>
      </div>
    );
  }

  if (!usuario) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Valida rol si se especifica
  if (rol && usuario.rol !== rol) {
    // Redirige al dashboard correspondiente si el rol no coincide
    const destino = usuario.rol === 'administrador' ? '/admin' : '/tecnico';
    return <Navigate to={destino} replace />;
  }

  return children;
}
