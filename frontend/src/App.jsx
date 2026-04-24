// =====================================================================
// APP — Router principal con rutas separadas por rol (RF-003)
// =====================================================================

import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';

import ProtectedRoute from './components/ProtectedRoute';
import Layout         from './components/Layout';

// Paginas publicas
import Login from './pages/Login';

// Paginas del tecnico
import TecnicoDashboard    from './pages/tecnico/Dashboard';
import TecnicoNuevoReporte from './pages/tecnico/NuevoReporte';
import TecnicoMisReportes  from './pages/tecnico/MisReportes';

// Paginas del administrador
import AdminDashboard      from './pages/admin/Dashboard';
import AdminTecnicos       from './pages/admin/Tecnicos';
import AdminCatalogoUPS    from './pages/admin/CatalogoUPS';
import AdminChecklist      from './pages/admin/Checklist';
import AdminTodosReportes  from './pages/admin/TodosReportes';

export default function App() {
  const { usuario } = useAuth();

  return (
    <Routes>
      {/* Raiz: redirige segun rol */}
      <Route path="/" element={
        usuario
          ? <Navigate to={usuario.rol === 'administrador' ? '/admin' : '/tecnico'} replace />
          : <Navigate to="/login" replace />
      } />

      {/* Login publico */}
      <Route path="/login" element={<Login />} />

      {/* ================= RUTAS DEL TECNICO ================= */}
      <Route path="/tecnico" element={
        <ProtectedRoute rol="tecnico"><Layout /></ProtectedRoute>
      }>
        <Route index              element={<TecnicoDashboard />} />
        <Route path="nuevo"       element={<TecnicoNuevoReporte />} />
        <Route path="nuevo/:id"   element={<TecnicoNuevoReporte />} />
        <Route path="reportes"    element={<TecnicoMisReportes />} />
      </Route>

      {/* ================= RUTAS DEL ADMINISTRADOR ================= */}
      <Route path="/admin" element={
        <ProtectedRoute rol="administrador"><Layout /></ProtectedRoute>
      }>
        <Route index          element={<AdminDashboard />} />
        <Route path="tecnicos" element={<AdminTecnicos />} />
        <Route path="ups"      element={<AdminCatalogoUPS />} />
        <Route path="checklist" element={<AdminChecklist />} />
        <Route path="reportes" element={<AdminTodosReportes />} />
      </Route>

      {/* 404 */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
