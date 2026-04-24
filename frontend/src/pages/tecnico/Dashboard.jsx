// =====================================================================
// DASHBOARD DEL TECNICO
// Replica el wireframe 2 (Captura_de_pantalla_2026-04-20_124143.png)
// Muestra solo los reportes del tecnico autenticado (RF-014).
// =====================================================================

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Download } from 'lucide-react';
import { reportsAPI, pdfAPI } from '../../services/api';
import { formatFecha, descargarBlob, getErrorMessage } from '../../utils/helpers';
import KpiCard from '../../components/KpiCard';

export default function TecnicoDashboard() {
  const [stats,    setStats]    = useState(null);
  const [reportes, setReportes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error,    setError]    = useState(null);

  useEffect(() => {
    cargar();
  }, []);

  async function cargar() {
    setCargando(true);
    try {
      const [r1, r2] = await Promise.all([
        reportsAPI.stats(),
        reportsAPI.listar()
      ]);
      setStats(r1.data);
      setReportes(r2.data.reportes.slice(0, 5));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setCargando(false);
    }
  }

  async function descargarPDF(reporteId, folio) {
    try {
      const res = await pdfAPI.descargar(reporteId);
      descargarBlob(res.data, `reporte_${folio}.pdf`);
    } catch (err) {
      alert('Error al descargar el PDF: ' + getErrorMessage(err));
    }
  }

  const mesActual = new Date().toLocaleDateString('es-MX', { month: 'long', year: 'numeric' });

  return (
    <div className="flex flex-col gap-6">

      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-ink-50">Mi dashboard</h1>
          <p className="text-ink-300 text-sm">
            Resumen de mis reportes — {mesActual}
          </p>
        </div>
        <Link to="/tecnico/nuevo" className="btn-primary flex items-center gap-2 self-start">
          <Plus size={18} /> Nuevo reporte
        </Link>
      </div>

      {error && (
        <div className="bg-red-900/30 border border-red-700 text-red-200 px-4 py-2 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          titulo="Mis reportes totales"
          valor={cargando ? '...' : stats?.kpis?.total ?? 0}
          subtitulo={`${stats?.kpis?.este_mes ?? 0} este mes`}
          color="brand"
        />
        <KpiCard
          titulo="Preventivos"
          valor={cargando ? '...' : stats?.kpis?.preventivos ?? 0}
          subtitulo={porcentaje(stats?.kpis?.preventivos, stats?.kpis?.total)}
          color="green"
        />
        <KpiCard
          titulo="Correctivos"
          valor={cargando ? '...' : stats?.kpis?.correctivos ?? 0}
          subtitulo={porcentaje(stats?.kpis?.correctivos, stats?.kpis?.total)}
          color="orange"
        />
        <KpiCard
          titulo="UPS a mi cargo"
          valor={cargando ? '...' : stats?.extras?.ups_a_cargo ?? 0}
          subtitulo="asignados"
          color="brand"
        />
      </div>

      {/* Reportes recientes */}
      <div className="card p-0 overflow-hidden">
        <div className="p-5 flex items-center justify-between">
          <div>
            <h2 className="font-semibold text-ink-50">Mis reportes recientes</h2>
            <p className="text-xs text-ink-400">Solo los reportes registrados por mí</p>
          </div>
          <Link to="/tecnico/reportes" className="btn-secondary text-sm">
            Ver todos
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-ink-900 text-ink-300">
              <tr>
                <th className="text-left font-medium px-5 py-2.5">Folio</th>
                <th className="text-left font-medium px-5 py-2.5">Fecha</th>
                <th className="text-left font-medium px-5 py-2.5">Equipo UPS</th>
                <th className="text-left font-medium px-5 py-2.5">Tipo</th>
                <th className="text-left font-medium px-5 py-2.5">Estado</th>
                <th className="text-left font-medium px-5 py-2.5">PDF</th>
              </tr>
            </thead>
            <tbody>
              {cargando && (
                <tr><td colSpan="6" className="px-5 py-6 text-center text-ink-400">Cargando...</td></tr>
              )}
              {!cargando && reportes.length === 0 && (
                <tr><td colSpan="6" className="px-5 py-6 text-center text-ink-400">
                  Aún no tienes reportes. <Link to="/tecnico/nuevo" className="text-brand-300 hover:underline">Crear el primero</Link>.
                </td></tr>
              )}
              {reportes.map(r => (
                <tr key={r.id} className="border-t border-ink-700 hover:bg-ink-900/50">
                  <td className="px-5 py-2.5 font-semibold text-brand-300">{r.folio}</td>
                  <td className="px-5 py-2.5 text-ink-300">{formatFecha(r.fecha_servicio)}</td>
                  <td className="px-5 py-2.5 text-ink-100">
                    {r.ups_id} · {r.ups_area}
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
                    <button
                      onClick={() => descargarPDF(r.id, r.folio)}
                      className="p-1.5 rounded-lg border border-ink-600 hover:bg-ink-700 text-ink-200"
                      title="Descargar PDF"
                    >
                      <Download size={16} />
                    </button>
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

function porcentaje(parte, total) {
  if (!total) return '0%';
  return Math.round((parte / total) * 100) + '%';
}
