// =====================================================================
// ADMIN: CONFIGURACIÓN DEL CHECKLIST
// Gestión de categorías e ítems del checklist (RF-009)
// =====================================================================

import React, { useState, useEffect } from 'react';
import { Plus, Edit, Trash2, GripVertical, Eye, EyeOff } from 'lucide-react';
import { checklistAPI } from '../../services/api';

export default function AdminChecklist() {
  const [categorias, setCategorias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editandoItem, setEditandoItem] = useState(null);
  const [formData, setFormData] = useState({
    categoria_id: '',
    descripcion: '',
    orden: ''
  });

  useEffect(() => {
    cargarChecklist();
  }, []);

  const cargarChecklist = async () => {
    try {
      const response = await checklistAPI.obtenerAdmin();
      setCategorias(response.data.categorias);
    } catch (error) {
      console.error('Error cargando checklist:', error);
    } finally {
      setLoading(false);
    }
  };

  const abrirModal = (item = null, categoriaId = null) => {
    if (item) {
      setEditandoItem(item);
      setFormData({
        categoria_id: item.categoria_id,
        descripcion: item.descripcion,
        orden: item.orden
      });
    } else {
      setEditandoItem(null);
      setFormData({
        categoria_id: categoriaId || '',
        descripcion: '',
        orden: ''
      });
    }
    setShowModal(true);
  };

  const cerrarModal = () => {
    setShowModal(false);
    setEditandoItem(null);
  };

  const manejarSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editandoItem) {
        await checklistAPI.editarItem(editandoItem.id, formData);
      } else {
        await checklistAPI.crearItem(formData);
      }
      cargarChecklist();
      cerrarModal();
    } catch (error) {
      console.error('Error guardando ítem:', error);
      alert('Error al guardar: ' + (error.response?.data?.mensaje || error.message));
    }
  };

  const eliminarItem = async (id) => {
    if (!confirm('¿Eliminar este ítem del checklist? Esta acción no afectará reportes ya generados.')) {
      return;
    }
    try {
      await checklistAPI.eliminarItem(id);
      cargarChecklist();
    } catch (error) {
      console.error('Error eliminando ítem:', error);
    }
  };

  if (loading) {
    return <div className="p-6 text-center text-ink-200">Cargando configuración del checklist...</div>;
  }

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">Configuración del checklist</h1>
          <p className="text-ink-300">Gestión de categorías e ítems de verificación</p>
        </div>
        <button
          onClick={() => abrirModal()}
          className="btn-primary flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          Agregar ítem
        </button>
      </div>

      <div className="space-y-6">
        {categorias.map((categoria) => (
          <div key={categoria.id} className="card overflow-hidden p-0">
            {/* Header de categoría */}
            <div className="bg-brand-900 p-4 flex justify-between items-center">
              <div>
                <h2 className="text-lg font-semibold text-white">{categoria.nombre}</h2>
                <p className="text-brand-200 text-sm">
                  {categoria.items.length} ítems
                </p>
              </div>
              <button
                onClick={() => abrirModal(null, categoria.id)}
                className="bg-brand-600 hover:bg-brand-500 text-white px-3 py-1 rounded text-sm flex items-center gap-1"
              >
                <Plus className="w-3 h-3" />
                Agregar
              </button>
            </div>

            {/* Lista de ítems */}
            <div className="p-4">
              {categoria.items.length === 0 ? (
                <p className="text-ink-300 text-center py-4">No hay ítems en esta categoría</p>
              ) : (
                <div className="space-y-2">
                  {categoria.items.map((item) => (
                    <div 
                      key={item.id} 
                      className={`flex items-center gap-3 p-3 rounded-lg border ${
                        item.activo 
                          ? 'bg-ink-700 border-ink-600' 
                          : 'bg-ink-800 border-ink-700 opacity-60'
                      }`}
                    >
                      <div className="text-ink-400 cursor-move">
                        <GripVertical className="w-4 h-4" />
                      </div>

                      <div className="w-8 text-sm text-ink-300 text-center font-mono">
                        {item.orden}
                      </div>

                      <div className="flex-1">
                        <p className={`text-sm ${item.activo ? 'text-white' : 'text-ink-300'}`}>
                          {item.descripcion}
                        </p>
                      </div>

                      <div className="flex items-center">
                        {item.activo ? (
                          <Eye className="w-4 h-4 text-green-400" />
                        ) : (
                          <EyeOff className="w-4 h-4 text-red-400" />
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => abrirModal(item)}
                          className="p-1.5 text-brand-300 hover:bg-ink-600 rounded transition-colors"
                          title="Editar"
                        >
                          <Edit className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => eliminarItem(item.id)}
                          className="p-1.5 text-red-400 hover:bg-ink-600 rounded transition-colors"
                          title="Eliminar"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="card w-full max-w-lg">
            <h2 className="text-xl font-bold text-white mb-4">
              {editandoItem ? 'Editar ítem' : 'Nuevo ítem del checklist'}
            </h2>

            <form onSubmit={manejarSubmit} className="space-y-4">
              <div>
                <label className="block text-ink-200 text-sm font-medium mb-1">
                  Categoría *
                </label>
                <select
                  value={formData.categoria_id}
                  onChange={(e) => setFormData(prev => ({...prev, categoria_id: e.target.value}))}
                  className="input-base"
                  required
                >
                  <option value="">Seleccionar categoría</option>
                  {categorias.map(cat => (
                    <option key={cat.id} value={cat.id}>{cat.nombre}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-ink-200 text-sm font-medium mb-1">
                  Descripción del ítem *
                </label>
                <textarea
                  value={formData.descripcion}
                  onChange={(e) => setFormData(prev => ({...prev, descripcion: e.target.value}))}
                  className="input-base"
                  rows="3"
                  placeholder="Ej: Limpieza general del equipo"
                  required
                />
              </div>

              <div>
                <label className="block text-ink-200 text-sm font-medium mb-1">
                  Orden (opcional)
                </label>
                <input
                  type="number"
                  value={formData.orden}
                  onChange={(e) => setFormData(prev => ({...prev, orden: e.target.value}))}
                  className="input-base"
                  placeholder="Se asigna automáticamente si se deja vacío"
                />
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
                  {editandoItem ? 'Actualizar' : 'Crear'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <div className="mt-8 p-4 bg-brand-900/30 border border-brand-700/30 rounded-lg">
        <h3 className="text-white font-semibold mb-2">ℹ️ Información importante</h3>
        <ul className="text-brand-200 text-sm space-y-1">
          <li>• Los cambios al checklist no afectan reportes ya generados.</li>
          <li>• Al eliminar un ítem, se desactiva pero se conserva para referencia histórica.</li>
          <li>• Los técnicos solo ven los ítems activos al crear nuevos reportes.</li>
        </ul>
      </div>
    </div>
  );
}
