// =====================================================================
// KPI CARD — Tarjeta reutilizable para mostrar metricas
// =====================================================================

export default function KpiCard({ titulo, valor, subtitulo, color = 'brand' }) {
  const colores = {
    brand:   'border-l-brand-400',
    green:   'border-l-green-400',
    orange:  'border-l-orange-400',
    amber:   'border-l-amber-400',
    purple:  'border-l-purple-400'
  };

  const coloresSub = {
    brand:  'bg-brand-900/40 text-brand-200 border-brand-700/50',
    green:  'bg-green-900/40 text-green-300 border-green-700/50',
    orange: 'bg-orange-900/40 text-orange-300 border-orange-700/50',
    amber:  'bg-amber-900/40 text-amber-300 border-amber-700/50',
    purple: 'bg-purple-900/40 text-purple-300 border-purple-700/50'
  };

  return (
    <div className={`card border-l-4 ${colores[color]} flex flex-col gap-1`}>
      <div className="text-xs text-ink-300 font-medium">{titulo}</div>
      <div className="text-3xl font-bold text-ink-50">{valor ?? '—'}</div>
      {subtitulo && (
        <div className={`inline-block self-start mt-1 px-2.5 py-0.5 rounded-full text-xs font-medium border ${coloresSub[color]}`}>
          {subtitulo}
        </div>
      )}
    </div>
  );
}
