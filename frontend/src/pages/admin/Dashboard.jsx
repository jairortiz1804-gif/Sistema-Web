// =====================================================================
// DASHBOARD DEL ADMINISTRADOR
// Replica el wireframe 5 (Captura_de_pantalla_2026-04-20_124251.png)
// Muestra KPIs del sistema completo + resumen por tecnico.
// =====================================================================

import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { reportsAPI, pdfAPI } from '../../services/api';
import { formatFecha, descargarBlob, getErrorMessage } from '../../utils/helpers';
import KpiCard from '../../components/KpiCard';

export default function AdminDashboard() {
  const [stats,    setStats]    = useState(null);
  const [reportes, setReportes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error,    setError]    = useState(null);

  useEffect(() => { cargar(); }, []);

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

  async function descargarPDF(id, folio) {
    try {
      const res = await pdfAPI.descargar(id);
      descargarBlob(res.data, `reporte_${folio}.pdf`);
    } catch (err) {
      alert('Error al descargar: ' + getErrorMessage(err));
    }
  }

  return (
    <div className="flex flex-col gap-6">

      <div>
        <h1 className="text-2xl font-bold text-ink-50">Dashboard general</h1>
        <p className="text-ink-300 text-sm">Vista completa de todos los técnicos y equipos</p>
      </div>

      {error && (
        <div className="bg-red-900/30 border border-red-700 text-red-200 px-4 py-2 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          titulo="Total reportes (sistema)"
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
          titulo="Técnicos activos"
          valor={cargando ? '...' : stats?.extras?.tecnicos_activos ?? 0}
          subtitulo="registrados"
          color="purple"
        />
      </div>

      {/* Paneles resumen */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Resumen por tecnico */}
        <div className="card p-0 overflow-hidden">
          <div className="p-5 pb-3">
            <h2 className="font-semibold text-ink-50">Resumen por técnico</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ink-900 text-ink-300">
                <tr>
                  <th className="text-left font-medium px-5 py-2.5">Técnico</th>
                  <th className="text-left font-medium px-5 py-2.5">Reportes</th>
                  <th className="text-left font-medium px-5 py-2.5">Último</th>
                </tr>
              </thead>
              <tbody>
                {stats?.extras?.resumen_tecnicos?.map((t, i) => (
                  <tr key={i} className="border-t border-ink-700 hover:bg-ink-900/50">
                    <td className="px-5 py-2.5 font-medium text-ink-100">
                      {t.nombre.split(' ').slice(0, 2).join(' ')}
                    </td>
                    <td className="px-5 py-2.5 text-ink-300">{t.reportes}</td>
                    <td className="px-5 py-2.5 text-ink-400 text-xs">{formatFecha(t.ultimo)}</td>
                  </tr>
                ))}
                {(!stats?.extras?.resumen_tecnicos || stats.extras.resumen_tecnicos.length === 0) && !cargando && (
                  <tr><td colSpan="3" className="px-5 py-6 text-center text-ink-400">Sin datos</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Reportes recientes (todos) */}
        <div className="card p-0 overflow-hidden">
          <div className="p-5 pb-3">
            <h2 className="font-semibold text-ink-50">Reportes recientes (todos)</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-ink-900 text-ink-300">
                <tr>
                  <th className="text-left font-medium px-5 py-2.5">Folio</th>
                  <th className="text-left font-medium px-5 py-2.5">Equipo</th>
                  <th className="text-left font-medium px-5 py-2.5">Técnico</th>
                  <th className="text-left font-medium px-5 py-2.5">PDF</th>
                </tr>
              </thead>
              <tbody>
                {reportes.map(r => (
                  <tr key={r.id} className="border-t border-ink-700 hover:bg-ink-900/50">
                    <td className="px-5 py-2.5 font-semibold text-brand-300">{r.folio}</td>
                    <td className="px-5 py-2.5 text-ink-100 text-xs">
                      {r.ups_id} · {r.ups_area}
                    </td>
                    <td className="px-5 py-2.5 text-ink-300 text-xs">
                      {r.tecnico_nombre?.split(' ')[0]}
                    </td>
                    <td className="px-5 py-2.5">
                      <button
                        onClick={() => descargarPDF(r.id, r.folio)}
                        className="p-1.5 rounded-lg border border-ink-600 hover:bg-ink-700"
                        title="Descargar PDF"
                      >
                        <Download size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
                {reportes.length === 0 && !cargando && (
                  <tr><td colSpan="4" className="px-5 py-6 text-center text-ink-400">Sin reportes</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

function porcentaje(parte, total) {
  if (!total) return '0%';
  return Math.round((parte / total) * 100) + '%';
}
