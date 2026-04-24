// =====================================================================
// LOGIN — Pantalla de inicio de sesion con selector de rol
// Replica el wireframe 1 (Captura_de_pantalla_2026-04-20_124124.png)
// Implementa RF-002 (login seguro) y HU-001.
// =====================================================================

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Zap } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../utils/helpers';

export default function Login() {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [rol,       setRol]       = useState('tecnico'); // 'tecnico' | 'administrador'
  const [usuario,   setUsuario]   = useState('');
  const [password,  setPassword]  = useState('');
  const [error,     setError]     = useState(null);
  const [cargando,  setCargando]  = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError(null);
    setCargando(true);

    try {
      const u = await login(usuario.trim(), password, rol);
      const destino = u.rol === 'administrador' ? '/admin' : '/tecnico';
      navigate(destino, { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setCargando(false);
    }
  }

  return (
    <div className="min-h-screen bg-ink-900 flex flex-col">
      {/* Tab superior "Inicio de sesion" */}
      <div className="bg-ink-950 px-4 py-2 border-b border-ink-800">
        <span className="text-brand-300 text-sm px-2 py-1 rounded">
          Inicio de sesión
        </span>
      </div>

      <div className="flex-1 bg-brand-900 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-ink-800 border border-ink-700 rounded-2xl p-6 sm:p-8 shadow-xl">

          {/* Logo */}
          <div className="flex flex-col items-center mb-6">
            <div className="bg-brand-500 w-14 h-14 rounded-2xl flex items-center justify-center mb-3">
              <Zap size={28} className="text-white" />
            </div>
            <h1 className="text-xl font-bold text-ink-50">Sistema UPS</h1>
            <p className="text-sm text-ink-300">Hospital General de México</p>
          </div>

          {/* Selector de rol */}
          <div className="bg-ink-900 border border-ink-700 rounded-xl p-1 flex mb-5">
            <button
              type="button"
              onClick={() => setRol('tecnico')}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${
                rol === 'tecnico'
                  ? 'bg-ink-800 text-brand-300 shadow'
                  : 'text-ink-300 hover:text-ink-100'
              }`}
            >
              Técnico
            </button>
            <button
              type="button"
              onClick={() => setRol('administrador')}
              className={`flex-1 py-2 rounded-lg text-sm font-medium transition ${
                rol === 'administrador'
                  ? 'bg-ink-800 text-brand-300 shadow'
                  : 'text-ink-300 hover:text-ink-100'
              }`}
            >
              Administrador
            </button>
          </div>

          {/* Formulario */}
          <form onSubmit={submit} className="flex flex-col gap-4">
            <div>
              <label className="text-sm text-ink-200 font-medium block mb-1">Usuario</label>
              <input
                type="text"
                value={usuario}
                onChange={e => setUsuario(e.target.value)}
                placeholder={rol === 'tecnico' ? 'hernandez.irving' : 'lozano.ramon'}
                className="input-base"
                autoComplete="username"
                required
              />
            </div>

            <div>
              <label className="text-sm text-ink-200 font-medium block mb-1">Contraseña</label>
              <input
                type="password"
                value={password}
                onChange={e => setPassword(e.target.value)}
                placeholder="••••••••"
                className="input-base"
                autoComplete="current-password"
                required
              />
            </div>

            {error && (
              <div className="bg-red-900/40 border border-red-700 text-red-200 px-3 py-2 rounded-lg text-sm">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="btn-primary py-2.5 mt-1"
              disabled={cargando}
            >
              {cargando ? 'Verificando...' : 'Iniciar sesión'}
            </button>

            <button
              type="button"
              className="text-brand-300 text-sm hover:underline text-center"
              onClick={() => alert('Por favor contacta al administrador del sistema.')}
            >
              ¿Olvidaste tu contraseña?
            </button>
          </form>

          {/* Hint de prueba */}
          <div className="mt-5 pt-4 border-t border-ink-700 text-xs text-ink-400 text-center">
            <p>Cuentas de prueba: cualquier usuario del seed</p>
            <p>Contraseña: <code className="text-brand-300">Crisma2026</code></p>
          </div>
        </div>
      </div>
    </div>
  );
}
