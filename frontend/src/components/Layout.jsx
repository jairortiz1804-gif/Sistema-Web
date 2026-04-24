// =====================================================================
// LAYOUT — Cascaron de las pantallas autenticadas
// Incluye sidebar (iconos) + topbar (titulo + usuario) + contenido.
// Responsive: en tablet/movil el sidebar es un drawer lateral.
// =====================================================================

import { Outlet, NavLink, useLocation } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  LayoutDashboard, Plus, Clock, Users, Zap, CheckSquare,
  FileText, LogOut, Menu, X
} from 'lucide-react';

export default function Layout() {
  const { usuario, logout, esTecnico, esAdministrador } = useAuth();
  const [sidebarAbierto, setSidebarAbierto] = useState(false);
  const location = useLocation();

  // Definicion del menu por rol (RF-003)
  const menuTecnico = [
    { to: '/tecnico',          icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/tecnico/nuevo',    icon: Plus,            label: 'Nuevo reporte' },
    { to: '/tecnico/reportes', icon: Clock,           label: 'Mis reportes' }
  ];

  const menuAdmin = [
    { to: '/admin',           icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/admin/tecnicos',  icon: Users,           label: 'Técnicos' },
    { to: '/admin/ups',       icon: Zap,             label: 'Catálogo UPS' },
    { to: '/admin/checklist', icon: CheckSquare,     label: 'Checklist' },
    { to: '/admin/reportes',  icon: FileText,        label: 'Todos los reportes' }
  ];

  const menu = esAdministrador ? menuAdmin : menuTecnico;

  // Navegacion horizontal (tabs arriba) - nombres simplificados
  const navHorizontal = esAdministrador
    ? [
        { to: '/admin',           label: 'Dashboard' },
        { to: '/admin/tecnicos',  label: 'Técnicos' },
        { to: '/admin/ups',       label: 'Catálogo UPS' },
        { to: '/admin/checklist', label: 'Checklist' },
        { to: '/admin/reportes',  label: 'Todos los reportes' }
      ]
    : [
        { to: '/tecnico',          label: 'Dashboard' },
        { to: '/tecnico/nuevo',    label: 'Nuevo reporte' },
        { to: '/tecnico/reportes', label: 'Mis reportes' }
      ];

  function cerrarSesion() {
    logout();
    window.location.href = '/login';
  }

  return (
    <div className="min-h-screen bg-ink-900 text-ink-50 flex flex-col">

      {/* ============== NAVEGACION HORIZONTAL SUPERIOR ============== */}
      <nav className="bg-ink-950 border-b border-ink-800 h-12 flex items-center px-4 gap-1 overflow-x-auto">
        <button
          className="lg:hidden mr-2 p-1.5 rounded hover:bg-ink-800"
          onClick={() => setSidebarAbierto(true)}
          aria-label="Abrir menu"
        >
          <Menu size={20} />
        </button>
        {navHorizontal.map(item => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/tecnico' || item.to === '/admin'}
            className={({ isActive }) =>
              `px-3 py-1.5 text-sm whitespace-nowrap rounded transition ${
                isActive
                  ? 'text-brand-300 border-b-2 border-brand-400'
                  : 'text-ink-300 hover:text-ink-100'
              }`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      {/* ============== BANNER DE VISTA DE PERFIL ============== */}
      <div className={`${esAdministrador ? 'bg-amber-900/20 border-amber-700/30' : 'bg-brand-900/20 border-brand-700/30'} border-b px-4 py-1.5 text-xs flex items-center gap-2`}>
        <span className="text-ink-300">
          {esAdministrador ? '⭐' : '👤'} Vista del perfil: {esAdministrador ? 'Administrador del sistema' : 'Técnico de mantenimiento'}
        </span>
      </div>

      {/* ============== HEADER AZUL CON TITULO ============== */}
      <header className="bg-brand-900 text-white px-5 py-3 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="bg-brand-500 w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0">
            <Zap size={22} className="text-white" />
          </div>
          <div>
            <h1 className="font-bold text-sm sm:text-base leading-tight">
              {esAdministrador ? 'Panel de administración' : 'Sistema UPS — CRISMA'}
            </h1>
            <p className="text-xs text-brand-200 leading-tight">
              {esAdministrador ? 'Hospital General de México — Control total del sistema' : 'Hospital General de México'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <div className="font-semibold text-sm leading-tight">{usuario?.nombre}</div>
            <div className="text-xs text-brand-200 leading-tight">
              {esAdministrador ? 'Administrador' : 'Técnico de mantenimiento'}
            </div>
          </div>
          <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm ${esAdministrador ? 'bg-amber-500 text-white' : 'bg-brand-400 text-white'}`}>
            {usuario?.iniciales || '??'}
          </div>
          <button
            onClick={cerrarSesion}
            className="text-brand-200 hover:text-white p-1"
            title="Cerrar sesión"
            aria-label="Cerrar sesion"
          >
            <LogOut size={18} />
          </button>
        </div>
      </header>

      {/* ============== BODY: SIDEBAR + CONTENT ============== */}
      <div className="flex flex-1 overflow-hidden">

        {/* Sidebar de iconos (lateral izquierdo) */}
        <aside
          className={`
            fixed lg:static top-0 left-0 h-full lg:h-auto z-40
            w-16 bg-brand-900 flex flex-col items-center py-4 gap-2
            transition-transform duration-300
            ${sidebarAbierto ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
          `}
        >
          <button
            className="lg:hidden absolute top-2 right-[-36px] bg-brand-900 p-2 rounded-r"
            onClick={() => setSidebarAbierto(false)}
          >
            <X size={18} />
          </button>

          {menu.map(item => {
            const Icon = item.icon;
            const active = location.pathname === item.to
              || (item.to !== '/tecnico' && item.to !== '/admin' && location.pathname.startsWith(item.to));
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/tecnico' || item.to === '/admin'}
                onClick={() => setSidebarAbierto(false)}
                title={item.label}
                className={`w-11 h-11 rounded-lg flex items-center justify-center transition ${
                  active
                    ? 'bg-brand-500 text-white'
                    : 'text-brand-200 hover:bg-brand-800 hover:text-white'
                }`}
              >
                <Icon size={20} />
              </NavLink>
            );
          })}

          <div className="flex-1" />

          <button
            onClick={cerrarSesion}
            className="w-11 h-11 rounded-lg flex items-center justify-center text-brand-200 hover:bg-brand-800 hover:text-white transition"
            title="Cerrar sesión"
          >
            <LogOut size={20} />
          </button>
        </aside>

        {/* Overlay cuando sidebar esta abierto en movil */}
        {sidebarAbierto && (
          <div
            className="fixed inset-0 bg-black/50 z-30 lg:hidden"
            onClick={() => setSidebarAbierto(false)}
          />
        )}

        {/* Contenido principal */}
        <main className="flex-1 overflow-auto p-4 sm:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
