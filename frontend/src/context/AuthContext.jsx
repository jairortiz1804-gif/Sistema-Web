// =====================================================================
// AUTH CONTEXT — Maneja el estado global de autenticacion
// =====================================================================

import { createContext, useContext, useState, useEffect } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [usuario, setUsuario]       = useState(null);
  const [cargando, setCargando]     = useState(true);

  // Al cargar la app, recupera sesion guardada
  useEffect(() => {
    const token = localStorage.getItem('ups_token');
    const userStr = localStorage.getItem('ups_usuario');

    if (token && userStr) {
      try {
        setUsuario(JSON.parse(userStr));
      } catch {
        localStorage.removeItem('ups_token');
        localStorage.removeItem('ups_usuario');
      }
    }
    setCargando(false);
  }, []);

  async function login(usuario, password, rol_solicitado) {
    const { data } = await authAPI.login(usuario, password, rol_solicitado);
    localStorage.setItem('ups_token',   data.token);
    localStorage.setItem('ups_usuario', JSON.stringify(data.usuario));
    setUsuario(data.usuario);
    return data.usuario;
  }

  function logout() {
    localStorage.removeItem('ups_token');
    localStorage.removeItem('ups_usuario');
    setUsuario(null);
  }

  const value = {
    usuario,
    cargando,
    login,
    logout,
    autenticado:     !!usuario,
    esTecnico:       usuario?.rol === 'tecnico',
    esAdministrador: usuario?.rol === 'administrador'
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
