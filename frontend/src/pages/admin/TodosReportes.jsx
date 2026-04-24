// =====================================================================
// ADMIN: TODOS LOS REPORTES DEL SISTEMA
// Vista completa de reportes de todos los técnicos (RF-012, RF-014)
// =====================================================================

import React, { useState, useEffect } from 'react';
import { Download, Filter, FileText, Calendar, User, Wrench } from 'lucide-react';
import { reportsAPI, usersAPI, upsAPI, pdfAPI } from '../../services/api';
import { descargarBlob } from '../../utils/helpers';

export default function AdminTodosReportes() {
  const [reportes, setReportes] = useState([]);
  const [tecnicos, setTecnicos] = useState([]);
  const [equipos, setEquipos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filtros, setFiltros] = useState({
    folio: '',
    tipo: '',
    tecnico_id: '',
    ups_id: '',
    fecha_desde: '',
    fecha_hasta: ''
  });

  useEffect(() => {
    cargarDatosIniciales();
  }, []);

  useEffect(() => {
    cargarReportes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filtros]);

  const cargarDatosIniciales = async () => {
    try {
      const [reportesRes, tecnicosRes, equiposRes] = await Promise.all([
        reportsAPI.listar(),
        usersAPI.listar(),
        upsAPI.listar()
      ]);
      
      setReportes(reportesRes.data.reportes);
      setTecnicos(tecnicosRes.data.usuarios.filter(u => u.rol === 'tecnico'));
      setEquipos(equiposRes.data.equipos);
    } catch (error) {
      console.error('Error cargando datos:', error);
    } finally {
      setLoading(false);
    }
  };

  const cargarReportes = async () => {
    try {
      const filtrosLimpios = {};
      Object.entries(filtros).forEach(([key, value]) => {
        if (value) filtrosLimpios[key] = value;
      });
      
      const response = await reportsAPI.listar(filtrosLimpios);
      setReportes(response.data.reportes);
    } catch (error) {
      console.error('Error cargando reportes:', error);
    }
  };

  const descargarPDF = async (reporteId, folio) => {
    try {
      const response = await pdfAPI.descargar(reporteId);
      descargarBlob(response.data, `reporte_${folio}.pdf`);
    } catch (error) {
      console.error('Error descargando PDF:', error);
      alert('Error al descargar el PDF');
    }
  };

  const actualizarFiltro = (campo, valor) => {
    setFiltros(prev => ({ ...prev, [campo]: valor }));
  };

  const limpiarFiltros = () => {
    setFiltros({
      folio: '', tipo: '', tecnico_id: '',
      ups_id: '', fecha_desde: '', fecha_hasta: ''
    });
  };

  if (loading) {
    return <div className="p-6 text-center text-ink-200">Cargando reportes...</div>;
  }

  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">Todos los reportes</h1>
          <p className="text-ink-300">Historial completo de todos los técnicos</p>
        </div>
        <div className="text-sm text-ink-300">
          {reportes.length} reporte{reportes.length !== 1 ? 's' : ''}
        </div>
      </div>

      {/* Filtros */}
      <div className="card mb-6">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-4 h-4 text-ink-300" />
          <span className="text-white font-medium">Filtros de búsqueda</span>
          <button
            onClick={limpiarFiltros}
            className="ml-auto text-brand-300 hover:text-brand-200 text-sm transition-colors"
          >
            Limpiar filtros
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          <div>
            <label className="block text-ink-200 text-xs font-medium mb-1">Folio</label>
            <input
              type="text"
              value={filtros.folio}
              onChange={(e) => actualizarFiltro('folio', e.target.value)}
              placeholder="MP-013"
              className="input-base text-sm"
            />
          </div>

          <div>
            <label className="block text-ink-200 text-xs font-medium mb-1">Tipo</label>
            <select
              value={filtros.tipo}
              onChange={(e) => actualizarFiltro('tipo', e.target.value)}
              className="input-base text-sm"
            >
              <option value="">Todos</option>
              <option value="preventivo">Preventivo</option>
              <option value="correctivo">Correctivo</option>
            </select>
          </div>

          <div>
            <label className="block text-ink-200 text-xs font-medium mb-1">Técnico</label>
            <select
              value={filtros.tecnico_id}
              onChange={(e) => actualizarFiltro('tecnico_id', e.target.value)}
              className="input-base text-sm"
            >
              <option value="">Todos</option>
              {tecnicos.map(tecnico => (
                <option key={tecnico.id} value={tecnico.id}>{tecnico.nombre}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-ink-200 text-xs font-medium mb-1">Equipo</label>
            <select
              value={filtros.ups_id}
              onChange={(e) => actualizarFiltro('ups_id', e.target.value)}
              className="input-base text-sm"
            >
              <option value="">Todos</option>
              {equipos.map(equipo => (
                <option key={equipo.id} value={equipo.id}>
                  {equipo.id} - {equipo.area}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-ink-200 text-xs font-medium mb-1">Desde</label>
            <input
              type="date"
              value={filtros.fecha_desde}
              onChange={(e) => actualizarFiltro('fecha_desde', e.target.value)}
              className="input-base text-sm"
            />
          </div>

          <div>
            <label className="block text-ink-200 text-xs font-medium mb-1">Hasta</label>
            <input
              type="date"
              value={filtros.fecha_hasta}
              onChange={(e) => actualizarFiltro('fecha_hasta', e.target.value)}
              className="input-base text-sm"
            />
          </div>
        </div>
      </div>

      {/* Lista de reportes */}
      <div className="card overflow-hidden p-0">
        <div className="grid grid-cols-8 gap-4 p-4 bg-ink-700 text-sm font-medium text-ink-200 uppercase tracking-wide">
          <div>Folio</div>
          <div>Fecha</div>
          <div>Tipo</div>
          <div>UPS</div>
          <div>Área</div>
          <div>Técnico</div>
          <div>Estado</div>
          <div>Acciones</div>
        </div>

        <div className="divide-y divide-ink-700">
          {reportes.map((reporte) => (
            <div key={reporte.id} className="grid grid-cols-8 gap-4 p-4 items-center hover:bg-ink-700/50 transition-colors">
              <div className="text-brand-300 font-mono font-medium">{reporte.folio}</div>
              
              <div className="text-ink-200 flex items-center gap-2">
                <Calendar className="w-4 h-4 text-ink-400" />
                {new Date(reporte.fecha_servicio).toLocaleDateString('es-MX')}
              </div>
              
              <div>
                <span className={reporte.tipo === 'preventivo' ? 'badge-preventivo' : 'badge-correctivo'}>
                  {reporte.tipo === 'preventivo' ? 'Preventivo' : 'Correctivo'}
                </span>
              </div>
              
              <div className="text-ink-200 font-mono text-sm">{reporte.ups_id}</div>
              
              <div className="text-ink-200 flex items-center gap-2">
                <Wrench className="w-4 h-4 text-ink-400" />
                {reporte.ups_area}
              </div>
              
              <div className="text-ink-200 flex items-center gap-2">
                <User className="w-4 h-4 text-ink-400" />
                <span className="truncate">{reporte.tecnico_nombre}</span>
              </div>
              
              <div>
                <span className="badge-listo">
                  {reporte.estado.charAt(0).toUpperCase() + reporte.estado.slice(1)}
                </span>
              </div>
              
              <div className="flex items-center gap-2">
                {reporte.pdf_generado && (
                  <button
                    onClick={() => descargarPDF(reporte.id, reporte.folio)}
                    className="p-2 text-brand-300 hover:bg-ink-700 rounded transition-colors"
                    title="Descargar PDF"
                  >
                    <Download className="w-4 h-4" />
                  </button>
                )}
                <button
                  className="p-2 text-ink-300 hover:bg-ink-700 rounded transition-colors"
                  title="Ver detalles"
                >
                  <FileText className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {reportes.length === 0 && (
          <div className="p-8 text-center text-ink-300">
            No se encontraron reportes con los filtros aplicados
          </div>
        )}
      </div>
    </div>
  );
}
