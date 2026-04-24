// =====================================================================
// GESTION DE TECNICOS (solo administrador)
// Replica el wireframe 6 (Captura_de_pantalla_2026-04-20_124303.png)
// =====================================================================

import { useEffect, useState } from 'react';
import { Plus, X } from 'lucide-react';
import { usersAPI } from '../../services/api';
import { getErrorMessage, generarIniciales } from '../../utils/helpers';

export default function AdminTecnicos() {
  const [usuarios, setUsuarios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [modalAbierto, setModalAbierto] = useState(false);
  const [editando, setEditando] = useState(null);
  const [form, setForm] = useState({ nombre: '', usuario: '', password: '', rol: 'tecnico' });
  const [error, setError] = useState(null);

  useEffect(() => { cargar(); }, []);

  async function cargar() {
    setCargando(true);
    try {
      const { data } = await usersAPI.listar();
      setUsuarios(data.usuarios);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setCargando(false);
    }
  }

  function abrirNuevo() {
    setEditando(null);
    setForm({ nombre: '', usuario: '', password: '', rol: 'tecnico' });
    setError(null);
    setModalAbierto(true);
  }

  function abrirEditar(u) {
    setEditando(u);
    setForm({ nombre: u.nombre, usuario: u.usuario, password: '', rol: u.rol });
    setError(null);
    setModalAbierto(true);
  }

  async function guardar(e) {
    e.preventDefault();
    setError(null);
    try {
      if (editando) {
        const payload = { nombre: form.nombre, usuario: form.usuario, rol: form.rol };
        if (form.password) payload.password = form.password;
        await usersAPI.editar(editando.id, payload);
      } else {
        await usersAPI.crear({ ...form, iniciales: generarIniciales(form.nombre) });
      }
      setModalAbierto(false);
      cargar();
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function toggleActivo(u) {
    if (!confirm(`¿${u.activo ? 'Desactivar' : 'Activar'} a ${u.nombre}?`)) return;
    try {
      await usersAPI.cambiarEstado(u.id, !u.activo);
      cargar();
    } catch (err) {
      alert('Error: ' + getErrorMessage(err));
    }
  }

  const tecnicos = usuarios.filter(u => u.rol === 'tecnico');
  const admins = usuarios.filter(u => u.rol === 'administrador');

  return (
    <div className="flex flex-col gap-5">

      <div>
        <h1 className="text-2xl font-bold text-ink-50">Gestión de técnicos</h1>
        <p className="text-ink-300 text-sm">Altas, bajas y modificaciones de cuentas</p>
      </div>

      {error && (
        <div className="bg-red-900/30 border border-red-700 text-red-200 px-4 py-2 rounded-lg text-sm">
          {error}
        </div>
      )}

      <div className="card p-0">
        <div className="p-5 flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-ink-50">Técnicos registrados</h2>
            <p className="text-xs text-ink-400">
              {cargando ? 'Cargando...' : `${tecnicos.filter(t => t.activo).length} cuentas activas`}
            </p>
          </div>
          <button onClick={abrirNuevo} className="btn-primary flex items-center gap-2">
            <Plus size={16} /> Nuevo técnico
          </button>
        </div>

        <div className="border-t border-ink-700">
          {tecnicos.map(u => (
            <div key={u.id} className="flex items-center gap-3 px-5 py-3 border-b border-ink-700 last:border-0 hover:bg-ink-900/50">
              <div className="w-10 h-10 rounded-full bg-brand-500 flex items-center justify-center font-bold text-white text-sm">
                {u.iniciales}
              </div>
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-ink-100 truncate">{u.nombre}</div>
                <div className="text-xs text-ink-400">
                  Técnico · {u.total_reportes} reportes · {u.usuario}
                </div>
              </div>
              <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${
                u.activo
                  ? 'bg-green-900/40 text-green-300 border-green-700/50'
                  : 'bg-red-900/40 text-red-300 border-red-700/50'
              }`}>
                ● {u.activo ? 'Activo' : 'Inactivo'}
              </span>
              <button
                onClick={() => abrirEditar(u)}
                className="btn-secondary text-xs px-3 py-1"
              >
                Editar
              </button>
              <button
                onClick={() => toggleActivo(u)}
                className={`text-xs px-3 py-1 rounded-lg border ${
                  u.activo
                    ? 'border-red-700 text-red-300 hover:bg-red-900/30'
                    : 'border-green-700 text-green-300 hover:bg-green-900/30'
                }`}
              >
                {u.activo ? 'Desactivar' : 'Activar'}
              </button>
            </div>
          ))}
          {!cargando && tecnicos.length === 0 && (
            <div className="p-6 text-center text-ink-400">Sin técnicos registrados.</div>
          )}
        </div>
      </div>

      {admins.length > 0 && (
        <div className="card p-0">
          <div className="p-5">
            <h2 className="font-semibold text-ink-50">Administradores</h2>
          </div>
          <div className="border-t border-ink-700">
            {admins.map(u => (
              <div key={u.id} className="flex items-center gap-3 px-5 py-3 border-b border-ink-700 last:border-0">
                <div className="w-10 h-10 rounded-full bg-amber-500 flex items-center justify-center font-bold text-white text-sm">
                  {u.iniciales}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="font-semibold text-ink-100">{u.nombre}</div>
                  <div className="text-xs text-ink-400">Administrador · {u.usuario}</div>
                </div>
                <button onClick={() => abrirEditar(u)} className="btn-secondary text-xs px-3 py-1">
                  Editar
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modal */}
      {modalAbierto && (
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-ink-800 border border-ink-700 rounded-2xl w-full max-w-md">
            <div className="flex items-center justify-between p-5 border-b border-ink-700">
              <h2 className="font-bold text-ink-50">
                {editando ? 'Editar cuenta' : 'Nueva cuenta'}
              </h2>
              <button onClick={() => setModalAbierto(false)} className="p-1.5 hover:bg-ink-700 rounded">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={guardar} className="p-5 flex flex-col gap-3">
              <div>
                <label className="text-sm text-ink-200 block mb-1">Nombre completo *</label>
                <input type="text" value={form.nombre}
                  onChange={e => setForm({ ...form, nombre: e.target.value })}
                  className="input-base" required />
              </div>
              <div>
                <label className="text-sm text-ink-200 block mb-1">Usuario *</label>
                <input type="text" value={form.usuario}
                  onChange={e => setForm({ ...form, usuario: e.target.value })}
                  className="input-base" required />
              </div>
              <div>
                <label className="text-sm text-ink-200 block mb-1">
                  Contraseña {editando && <span className="text-ink-400 text-xs">(dejar vacío para no cambiar)</span>} {!editando && '*'}
                </label>
                <input type="password" value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  className="input-base" required={!editando} minLength={6} />
              </div>
              <div>
                <label className="text-sm text-ink-200 block mb-1">Rol *</label>
                <select value={form.rol}
                  onChange={e => setForm({ ...form, rol: e.target.value })}
                  className="input-base">
                  <option value="tecnico">Técnico</option>
                  <option value="administrador">Administrador</option>
                </select>
              </div>

              {error && (
                <div className="bg-red-900/30 border border-red-700 text-red-200 px-3 py-2 rounded text-sm">
                  {error}
                </div>
              )}

              <div className="flex gap-2 pt-2">
                <button type="button" onClick={() => setModalAbierto(false)} className="btn-secondary flex-1">
                  Cancelar
                </button>
                <button type="submit" className="btn-primary flex-1">
                  {editando ? 'Guardar cambios' : 'Crear cuenta'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
