// =====================================================================
// ADMIN: CATÁLOGO DE EQUIPOS UPS
// Página para alta, edición y consulta de equipos UPS (solo administrador)
// =====================================================================

import React, { useState, useEffect } from 'react';
import { Plus, Edit, Power, Building, Zap } from 'lucide-react';
import { upsAPI } from '../../services/api';

export default function AdminCatalogoUPS() {
  const [equipos, setEquipos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editando, setEditando] = useState(null);
  const [formData, setFormData] = useState({
    id: '',
    modelo: '',
    marca: '',
    numero_serie: '',
    kva: '',
    area: '',
    ubicacion: '',
    tipo_ups: 'Doble conversión online'
  });

  useEffect(() => {
    cargarEquipos();
  }, []);

  const cargarEquipos = async () => {
    try {
      const response = await upsAPI.listar();
      setEquipos(response.data.equipos);
    } catch (error) {
      console.error('Error cargando equipos:', error);
    } finally {
      setLoading(false);
    }
  };

  const abrirModal = (equipo = null) => {
    if (equipo) {
      setEditando(equipo);
      setFormData({
        id: equipo.id,
        modelo: equipo.modelo,
        marca: equipo.marca,
        numero_serie: equipo.numero_serie,
        kva: equipo.kva,
        area: equipo.area,
        ubicacion: equipo.ubicacion || '',
        tipo_ups: equipo.tipo_ups || 'Doble conversión online'
      });
    } else {
      setEditando(null);
      setFormData({
        id: '',
        modelo: '',
        marca: '',
        numero_serie: '',
        kva: '',
        area: '',
        ubicacion: '',
        tipo_ups: 'Doble conversión online'
      });
    }
    setShowModal(true);
  };

  const cerrarModal = () => {
    setShowModal(false);
    setEditando(null);
  };

  const manejarSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editando) {
        await upsAPI.editar(editando.id, formData);
      } else {
        await upsAPI.crear(formData);
      }
      cargarEquipos();
      cerrarModal();
    } catch (error) {
      console.error('Error guardando equipo:', error);
      alert('Error al guardar el equipo: ' + (error.response?.data?.mensaje || error.message));
    }
  };

  const cambiarEstado = async (id, activo) => {
    try {
      await upsAPI.cambiarEstado(id, !activo);
      cargarEquipos();
    } catch (error) {
      console.error('Error cambiando estado:', error);
    }
  };

  if (loading) {
    return <div className="p-6 text-center text-ink-200">Cargando equipos UPS...</div>;
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">Catálogo de equipos UPS</h1>
          <p className="text-ink-300">Alta, modificación y baja de equipos</p>
        </div>
        <button
          onClick={() => abrirModal()}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Alta de equipo
        </button>
      </div>

      {/* Lista de equipos */}
      <div className="card overflow-hidden p-0">
        <div className="grid grid-cols-7 gap-4 p-4 bg-ink-700 text-sm font-medium text-ink-200 uppercase tracking-wide">
          <div>ID</div>
          <div>Modelo</div>
          <div>Marca</div>
          <div>Área</div>
          <div>KVA</div>
          <div>No. Serie</div>
          <div>Acciones</div>
        </div>

        <div className="divide-y divide-ink-700">
          {equipos.map((equipo) => (
            <div key={equipo.id} className="grid grid-cols-7 gap-4 p-4 items-center hover:bg-ink-700/50 transition-colors">
              <div className="text-brand-300 font-mono font-medium">{equipo.id}</div>
              <div className="text-white font-medium">{equipo.modelo}</div>
              <div className="text-ink-200">{equipo.marca}</div>
              <div className="text-ink-200 flex items-center gap-2">
                <Building className="w-4 h-4 text-ink-400" />
                {equipo.area}
              </div>
              <div className="text-ink-200 flex items-center gap-2">
                <Zap className="w-4 h-4 text-yellow-500" />
                {equipo.kva}
              </div>
              <div className="text-ink-300 text-sm font-mono">{equipo.numero_serie}</div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => abrirModal(equipo)}
                  className="p-2 text-brand-300 hover:bg-ink-700 rounded transition-colors"
                  title="Editar"
                >
                  <Edit className="w-4 h-4" />
                </button>
                <button
                  onClick={() => cambiarEstado(equipo.id, equipo.activo)}
                  className={`p-2 rounded transition-colors hover:bg-ink-700 ${
                    equipo.activo ? 'text-green-400' : 'text-red-400'
                  }`}
                  title={equipo.activo ? 'Dar de baja' : 'Activar'}
                >
                  <Power className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {equipos.length === 0 && (
          <div className="p-8 text-center text-ink-300">
            No hay equipos UPS registrados. Haz clic en "Alta de equipo" para registrar el primero.
          </div>
        )}
      </div>

      {/* Modal de edición */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-2xl">
            <h2 className="text-xl font-bold text-white mb-4">
              {editando ? 'Editar equipo UPS' : 'Nuevo equipo UPS'}
            </h2>

            <form onSubmit={manejarSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-ink-200 text-sm font-medium mb-1">
                    ID del equipo *
                  </label>
                  <input
                    type="text"
                    value={formData.id}
                    onChange={(e) => setFormData(prev => ({...prev, id: e.target.value}))}
                    className="input-base"
                    placeholder="Ej: U-310"
                    required
                    disabled={!!editando}
                  />
                </div>
                <div>
                  <label className="block text-ink-200 text-sm font-medium mb-1">
                    KVA *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    value={formData.kva}
                    onChange={(e) => setFormData(prev => ({...prev, kva: e.target.value}))}
                    className="input-base"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-ink-200 text-sm font-medium mb-1">
                    Marca *
                  </label>
                  <input
                    type="text"
                    value={formData.marca}
                    onChange={(e) => setFormData(prev => ({...prev, marca: e.target.value}))}
                    className="input-base"
                    placeholder="Ej: GE"
                    required
                  />
                </div>
                <div>
                  <label className="block text-ink-200 text-sm font-medium mb-1">
                    Modelo *
                  </label>
                  <input
                    type="text"
                    value={formData.modelo}
                    onChange={(e) => setFormData(prev => ({...prev, modelo: e.target.value}))}
                    className="input-base"
                    placeholder="Ej: S6ULSERIE S2225"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-ink-200 text-sm font-medium mb-1">
                  Número de serie *
                </label>
                <input
                  type="text"
                  value={formData.numero_serie}
                  onChange={(e) => setFormData(prev => ({...prev, numero_serie: e.target.value}))}
                  className="input-base"
                  placeholder="Ej: P2300-2114-B395D"
                  required
                />
              </div>

              <div>
                <label className="block text-ink-200 text-sm font-medium mb-1">
                  Área *
                </label>
                <input
                  type="text"
                  value={formData.area}
                  onChange={(e) => setFormData(prev => ({...prev, area: e.target.value}))}
                  className="input-base"
                  placeholder="Ej: Torre Quirúrgica"
                  required
                />
              </div>

              <div>
                <label className="block text-ink-200 text-sm font-medium mb-1">
                  Ubicación física
                </label>
                <input
                  type="text"
                  value={formData.ubicacion}
                  onChange={(e) => setFormData(prev => ({...prev, ubicacion: e.target.value}))}
                  className="input-base"
                  placeholder="Ej: Planta baja · Cuarto eléctrico 1"
                />
              </div>

              <div>
                <label className="block text-ink-200 text-sm font-medium mb-1">
                  Tipo de UPS
                </label>
                <select
                  value={formData.tipo_ups}
                  onChange={(e) => setFormData(prev => ({...prev, tipo_ups: e.target.value}))}
                  className="input-base"
                >
                  <option value="Doble conversión online">Doble conversión online</option>
                  <option value="Line-interactive">Line-interactive</option>
                  <option value="Offline/Standby">Offline/Standby</option>
                </select>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={cerrarModal}
                  className="btn-secondary"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="btn-primary"
                >
                  {editando ? 'Actualizar' : 'Crear'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
