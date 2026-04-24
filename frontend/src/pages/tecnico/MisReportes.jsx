// =====================================================================
// MIS REPORTES — Historial del tecnico
// Replica el wireframe 4 (Captura_de_pantalla_2026-04-20_124231.png)
// Tecnico solo ve sus propios reportes (RF-014).
// =====================================================================

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Search, Edit } from 'lucide-react';
import { reportsAPI, pdfAPI } from '../../services/api';
import { formatFecha, descargarBlob, getErrorMessage } from '../../utils/helpers';

export default function MisReportes() {
  const [reportes, setReportes] = useState([]);
  const [filtroTipo, setFiltroTipo] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => { cargar(); }, []);

  async function cargar() {
    setCargando(true);
    try {
      const { data } = await reportsAPI.listar();
      setReportes(data.reportes);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setCargando(false);
    }
  }

  async function descargarPDF(id, folio) {
    try {
      const res = await pdfAPI.descargar(id);
      descargarBlob(res.data, `reporte_${folio}.pdf`);
    } catch (err) {
      alert('Error: ' + getErrorMessage(err));
    }
  }

  const reportesFiltrados = reportes.filter(r => {
    if (filtroTipo && r.tipo !== filtroTipo) return false;
    if (busqueda) {
      const texto = busqueda.toLowerCase();
      const match = r.folio.toLowerCase().includes(texto)
                 || r.ups_id?.toLowerCase().includes(texto)
                 || r.ups_area?.toLowerCase().includes(texto)
                 || r.ups_modelo?.toLowerCase().includes(texto);
      if (!match) return false;
    }
    return true;
  });

  return (
    <div className="flex flex-col gap-5">

      <div>
        <h1 className="text-2xl font-bold text-ink-50">Mis reportes</h1>
        <p className="text-ink-300 text-sm">Solo reportes registrados por mí</p>
      </div>

      {/* Filtros */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-400" />
          <input
            type="text"
            placeholder="Buscar por folio o equipo..."
            value={busqueda}
            onChange={e => setBusqueda(e.target.value)}
            className="input-base pl-10"
          />
        </div>
        <select
          value={filtroTipo}
          onChange={e => setFiltroTipo(e.target.value)}
          className="input-base sm:max-w-xs"
        >
          <option value="">Todos los tipos</option>
          <option value="preventivo">Preventivo</option>
          <option value="correctivo">Correctivo</option>
        </select>
      </div>

      {error && (
        <div className="bg-red-900/30 border border-red-700 text-red-200 px-4 py-2 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Tabla */}
      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-ink-900 text-ink-300">
              <tr>
                <th className="text-left font-medium px-5 py-2.5">Folio</th>
                <th className="text-left font-medium px-5 py-2.5">Fecha</th>
                <th className="text-left font-medium px-5 py-2.5">Equipo UPS</th>
                <th className="text-left font-medium px-5 py-2.5">Tipo</th>
                <th className="text-left font-medium px-5 py-2.5">Estado</th>
                <th className="text-left font-medium px-5 py-2.5">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {cargando && (
                <tr><td colSpan="6" className="px-5 py-6 text-center text-ink-400">Cargando...</td></tr>
              )}
              {!cargando && reportesFiltrados.length === 0 && (
                <tr><td colSpan="6" className="px-5 py-6 text-center text-ink-400">
                  No se encontraron reportes.
                </td></tr>
              )}
              {reportesFiltrados.map(r => (
                <tr key={r.id} className="border-t border-ink-700 hover:bg-ink-900/50">
                  <td className="px-5 py-2.5 font-semibold text-brand-300">{r.folio}</td>
                  <td className="px-5 py-2.5 text-ink-300">{formatFecha(r.fecha_servicio)}</td>
                  <td className="px-5 py-2.5 text-ink-100">
                    {r.ups_id} {r.ups_marca} {r.ups_modelo} · {r.ups_area}
                  </td>
                  <td className="px-5 py-2.5">
                    <span className={r.tipo === 'preventivo' ? 'badge-preventivo' : 'badge-correctivo'}>
                      {r.tipo === 'preventivo' ? 'Preventivo' : 'Correctivo'}
                    </span>
                  </td>
                  <td className="px-5 py-2.5">
                    <span className="badge-listo">
                      {r.pdf_generado ? 'PDF listo' : 'Borrador'}
                    </span>
                  </td>
                  <td className="px-5 py-2.5">
                    <div className="flex gap-1.5">
                      <Link
                        to={`/tecnico/nuevo/${r.id}`}
                        className="p-1.5 rounded-lg border border-ink-600 hover:bg-ink-700 text-ink-200"
                        title="Editar"
                      >
                        <Edit size={16} />
                      </Link>
                      <button
                        onClick={() => descargarPDF(r.id, r.folio)}
                        className="p-1.5 rounded-lg border border-ink-600 hover:bg-ink-700 text-ink-200"
                        title="Descargar PDF"
                      >
                        <Download size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
