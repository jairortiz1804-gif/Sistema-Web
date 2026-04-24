// =====================================================================
// NUEVO REPORTE — Formulario en 5 pasos (RF-001 a RF-011)
// Pasos: 1. Info general  2. Datos UPS  3. Instalacion electrica
//        4. Mediciones / Checklist    5. Fotos y firmas
// =====================================================================

import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Check, ChevronRight, ChevronLeft, Save, FileDown } from 'lucide-react';
import {
  reportsAPI, upsAPI, checklistAPI, photosAPI, signaturesAPI, pdfAPI
} from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  getErrorMessage, descargarBlob,
  ETIQUETAS_ROL_FIRMANTE, ETIQUETAS_MOMENTO
} from '../../utils/helpers';
import SignaturePad  from '../../components/SignaturePad';
import PhotoCapture  from '../../components/PhotoCapture';

const PASOS = [
  { n: 1, label: 'Info general' },
  { n: 2, label: 'Datos UPS' },
  { n: 3, label: 'Instalación eléc.' },
  { n: 4, label: 'Mediciones' },
  { n: 5, label: 'Fotos y firmas' }
];

const ROLES_FIRMANTE = ['area_usuaria', 'supervisor_contrato', 'tecnico', 'admin_contrato'];

export default function NuevoReporte() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { usuario } = useAuth();

  const [paso, setPaso] = useState(1);
  const [reporteId, setReporteId] = useState(id ? Number(id) : null);
  const [folio, setFolio] = useState('---');
  const [equiposUPS, setEquiposUPS] = useState([]);
  const [equipoSeleccionado, setEquipoSeleccionado] = useState(null);
  const [categoriasChecklist, setCategoriasChecklist] = useState([]);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState(null);
  const [mensaje, setMensaje] = useState(null);

  // Estado del formulario
  const [form, setForm] = useState({
    tipo: 'preventivo',
    fecha_servicio: new Date().toISOString().slice(0, 10),
    ups_id: '',
    // Informacion general (NUEVOS)
    empresa: '',
    contacto: '',
    direccion: '',
    ciudad: '',
    estado_ubicacion: '',
    codigo_postal: '',
    telefono: '',
    email: '',
    // Instalacion
    calibre_cable_entrada: '', calibre_cable_salida: '',
    distancia_tablero_ups: '', distancia_ups_tablero: '',
    interruptor_entrada: '',   interruptor_salida: '',
    // Voltajes entrada
    voltaje_entrada_f1f2: '', voltaje_entrada_f1n: '', voltaje_entrada_f2n: '',
    voltaje_entrada_f1t: '',  voltaje_entrada_f2t: '', voltaje_entrada_nt: '',
    // Voltajes salida
    voltaje_salida_f1f2: '',  voltaje_salida_f1n: '', voltaje_salida_f2n: '',
    voltaje_salida_f1t: '',   voltaje_salida_f2t: '', voltaje_salida_nt: '',
    // Corriente
    corriente_entrada: '', corriente_salida: '',
    frecuencia: '', porcentaje_carga: '',
    // Baterias
    numero_baterias: '', voltaje_banco: '',
    autonomia_minutos: '', temperatura: '',
    // Observaciones
    observaciones: '', recomendaciones: ''
  });

  const [respuestas, setRespuestas] = useState({});
  const [fotos, setFotos] = useState({ antes: null, durante: null, despues: null });
  const [firmas, setFirmas] = useState({});

  // --------- Carga inicial ---------
  useEffect(() => { cargarDatos(); }, []);

  async function cargarDatos() {
    try {
      const [upsRes, clRes] = await Promise.all([
        upsAPI.listar(true),
        checklistAPI.obtener()
      ]);
      setEquiposUPS(upsRes.data.equipos);
      setCategoriasChecklist(clRes.data.categorias);

      if (id) {
        const { data } = await reportsAPI.obtener(id);
        const r = data.reporte;
        setFolio(r.folio);
        setForm(prev => ({ ...prev, ...Object.fromEntries(
          Object.keys(prev).map(k => [k, r[k] ?? ''])
        ), ups_id: r.ups_id, tipo: r.tipo, fecha_servicio: r.fecha_servicio?.slice(0,10) }));

        const equipo = upsRes.data.equipos.find(e => e.id === r.ups_id);
        setEquipoSeleccionado(equipo);

        const { data: respData } = await checklistAPI.obtenerRespuestas(id);
        const mapa = {};
        for (const rr of respData.respuestas) {
          mapa[rr.item_id] = { resultado: rr.resultado, observacion: rr.observacion };
        }
        setRespuestas(mapa);

        const fotosMap = { antes: null, durante: null, despues: null };
        for (const f of data.fotos) {
          fotosMap[f.momento] = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api').replace('/api','') + f.archivo_path;
        }
        setFotos(fotosMap);

        const fm = {};
        for (const f of data.firmas) {
          fm[f.rol_firmante] = { nombre: f.nombre_firmante, puesto: f.puesto_firmante, cargada: true };
        }
        setFirmas(fm);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  function actualizar(k, v) {
    setForm(prev => ({ ...prev, [k]: v }));
  }

  function elegirUPS(upsId) {
    actualizar('ups_id', upsId);
    setEquipoSeleccionado(equiposUPS.find(e => e.id === upsId));
  }

  // --------- Guardado del reporte (crea o actualiza) ---------
  async function guardarReporte() {
    setGuardando(true);
    setError(null);
    try {
      if (!reporteId) {
        // Crear (solo paso 1) - ahora incluye los nuevos campos de info general
        const { data } = await reportsAPI.crear({
          tipo: form.tipo,
          fecha_servicio: form.fecha_servicio,
          ups_id: form.ups_id || null,
          empresa: form.empresa || null,
          contacto: form.contacto || null,
          direccion: form.direccion || null,
          ciudad: form.ciudad || null,
          estado_ubicacion: form.estado_ubicacion || null,
          codigo_postal: form.codigo_postal || null,
          telefono: form.telefono || null,
          email: form.email || null
        });
        setReporteId(data.id);
        setFolio(data.folio);
        setMensaje(`Reporte creado con folio ${data.folio}`);
      } else {
        // Actualizar - envía todos los campos del formulario
        const payload = { ...form };
        delete payload.ups_id;
        delete payload.tipo;
        delete payload.fecha_servicio;
        await reportsAPI.actualizar(reporteId, payload);
        setMensaje('Datos guardados correctamente.');
      }
    } catch (err) {
      setError(getErrorMessage(err));
      throw err;
    } finally {
      setGuardando(false);
    }
  }

  async function avanzar() {
    setMensaje(null);
    setError(null);

    // Validacion por paso
    if (paso === 1) {
      if (!form.tipo || !form.fecha_servicio) {
        setError('Completa el tipo de mantenimiento y la fecha de servicio.');
        return;
      }
      if (!form.empresa || !form.contacto || !form.direccion) {
        setError('Completa los campos obligatorios: Empresa, Contacto y Dirección.');
        return;
      }
    }
    if (paso === 2 && !form.ups_id) {
      setError('Selecciona un equipo UPS.');
      return;
    }

    try {
      await guardarReporte();
      setPaso(Math.min(paso + 1, 5));
      window.scrollTo(0, 0);
    } catch {
      // ya mostro el error
    }
  }

  function retroceder() {
    setPaso(Math.max(paso - 1, 1));
    window.scrollTo(0, 0);
  }

  // --------- Checklist ---------
  function marcarItem(itemId, resultado) {
    setRespuestas(prev => ({
      ...prev,
      [itemId]: { ...prev[itemId], resultado }
    }));
  }

  async function guardarChecklist() {
    if (!reporteId) return;
    const arr = Object.entries(respuestas).map(([item_id, v]) => ({
      item_id: Number(item_id),
      resultado: v.resultado,
      observacion: v.observacion || null
    })).filter(r => r.resultado);
    if (arr.length === 0) return;
    await checklistAPI.guardarRespuestas({ reporte_id: reporteId, respuestas: arr });
  }

  async function subirFoto(momento, base64) {
    if (!reporteId) {
      setError('Debes completar el paso 1 antes de subir fotos.');
      return;
    }
    try {
      const { data } = await photosAPI.subirBase64({
        reporte_id: reporteId,
        momento,
        imagen_base64: base64
      });
      const base = (import.meta.env.VITE_API_URL || 'http://localhost:4000/api').replace('/api','');
      setFotos(prev => ({ ...prev, [momento]: base + data.archivo_path }));
      setMensaje('Foto guardada.');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function guardarFirma(rol, base64, nombre, puesto) {
    if (!reporteId) {
      setError('Debes completar el paso 1 antes de firmar.');
      return;
    }
    try {
      await signaturesAPI.guardar({
        reporte_id: reporteId,
        rol_firmante: rol,
        nombre_firmante: nombre,
        puesto_firmante: puesto,
        firma_base64: base64
      });
      setFirmas(prev => ({ ...prev, [rol]: { nombre, puesto, cargada: true } }));
      setMensaje(`Firma de ${ETIQUETAS_ROL_FIRMANTE[rol]} guardada.`);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  async function finalizarYDescargar() {
    const itemsTotal = categoriasChecklist.reduce((s, c) => s + c.items.length, 0);
    const respondidos = Object.values(respuestas).filter(r => r.resultado).length;

    if (respondidos < itemsTotal) {
      if (!confirm(`Solo has respondido ${respondidos} de ${itemsTotal} ítems del checklist. ¿Continuar?`)) return;
    }

    const faltanFotos = Object.values(fotos).filter(f => !f).length;
    if (faltanFotos > 0) {
      if (!confirm(`Faltan ${faltanFotos} fotografías. ¿Continuar?`)) return;
    }

    try {
      await guardarChecklist();
      await reportsAPI.cambiarEstado(reporteId, 'firmado');
      const res = await pdfAPI.descargar(reporteId);
      descargarBlob(res.data, `reporte_${folio}.pdf`);
      navigate('/tecnico/reportes');
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }

  // ============================================================
  // ========================== RENDER ==========================
  // ============================================================
  return (
    <div className="flex flex-col gap-5">

      {/* Header */}
      <div className="bg-brand-900 -mx-4 sm:-mx-6 -mt-4 sm:-mt-6 px-5 py-4 flex items-center gap-3">
        <div className="bg-brand-500 w-11 h-11 rounded-lg flex items-center justify-center flex-shrink-0">
          <FileDown size={22} className="text-white" />
        </div>
        <div>
          <h1 className="font-bold text-ink-50">Nuevo reporte — {folio}</h1>
          <p className="text-xs text-brand-200">Folio generado automáticamente</p>
        </div>
      </div>

      {/* Barra de pasos */}
      <div className="flex items-center gap-1 sm:gap-2 overflow-x-auto pb-2">
        {PASOS.map((p, idx) => {
          const completado = paso > p.n;
          const activo = paso === p.n;
          return (
            <div key={p.n} className="flex items-center gap-1 sm:gap-2 flex-shrink-0">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${
                completado ? 'bg-green-600 text-white'
                : activo    ? 'bg-brand-500 text-white'
                            : 'bg-ink-700 text-ink-400'
              }`}>
                {completado ? <Check size={16} /> : p.n}
              </div>
              <span className={`text-sm font-medium whitespace-nowrap ${
                activo ? 'text-brand-300' : completado ? 'text-green-400' : 'text-ink-400'
              }`}>
                {p.label}
              </span>
              {idx < PASOS.length - 1 && (
                <div className={`w-4 sm:w-8 h-px ${completado ? 'bg-green-600' : 'bg-ink-700'}`} />
              )}
            </div>
          );
        })}
      </div>

      {/* UPS seleccionado (banner) */}
      {equipoSeleccionado && (
        <div className="bg-brand-900/30 border border-brand-700 rounded-lg px-4 py-2 text-sm">
          <span className="text-brand-200 font-medium">UPS seleccionado:</span>{' '}
          {equipoSeleccionado.id} · {equipoSeleccionado.marca} {equipoSeleccionado.modelo} ·
          {' '}{equipoSeleccionado.kva} KVA · {equipoSeleccionado.area}
        </div>
      )}

      {/* Mensajes */}
      {mensaje && (
        <div className="bg-green-900/30 border border-green-700 text-green-200 px-4 py-2 rounded-lg text-sm">
          {mensaje}
        </div>
      )}
      {error && (
        <div className="bg-red-900/30 border border-red-700 text-red-200 px-4 py-2 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* ======= PASO 1: INFO GENERAL ======= */}
      {paso === 1 && (
        <div className="card">
          <h2 className="font-semibold text-ink-50 mb-4">Información del reporte</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
            <div>
              <label className="text-sm text-ink-200 block mb-1">Tipo de mantenimiento *</label>
              <select
                value={form.tipo}
                onChange={e => actualizar('tipo', e.target.value)}
                className="input-base"
                disabled={!!reporteId}
              >
                <option value="preventivo">Preventivo</option>
                <option value="correctivo">Correctivo</option>
              </select>
            </div>
            <div>
              <label className="text-sm text-ink-200 block mb-1">Fecha de servicio *</label>
              <input
                type="date"
                value={form.fecha_servicio}
                onChange={e => actualizar('fecha_servicio', e.target.value)}
                className="input-base"
                disabled={!!reporteId}
              />
            </div>
          </div>

          <h2 className="font-semibold text-ink-50 mb-4">Datos del cliente / ubicación</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="text-sm text-ink-200 block mb-1">Empresa *</label>
              <input
                type="text"
                value={form.empresa}
                onChange={e => actualizar('empresa', e.target.value)}
                placeholder="Nombre de la empresa"
                className="input-base"
              />
            </div>
            <div>
              <label className="text-sm text-ink-200 block mb-1">Contacto *</label>
              <input
                type="text"
                value={form.contacto}
                onChange={e => actualizar('contacto', e.target.value)}
                placeholder="Nombre del contacto"
                className="input-base"
              />
            </div>
          </div>

          <div className="mb-4">
            <label className="text-sm text-ink-200 block mb-1">Dirección *</label>
            <textarea
              rows={2}
              value={form.direccion}
              onChange={e => actualizar('direccion', e.target.value)}
              placeholder="Dirección completa"
              className="input-base resize-none"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="text-sm text-ink-200 block mb-1">Ciudad</label>
              <input
                type="text"
                value={form.ciudad}
                onChange={e => actualizar('ciudad', e.target.value)}
                placeholder="Ciudad"
                className="input-base"
              />
            </div>
            <div>
              <label className="text-sm text-ink-200 block mb-1">Estado</label>
              <input
                type="text"
                value={form.estado_ubicacion}
                onChange={e => actualizar('estado_ubicacion', e.target.value)}
                placeholder="Estado"
                className="input-base"
              />
            </div>
            <div>
              <label className="text-sm text-ink-200 block mb-1">Código postal</label>
              <input
                type="text"
                value={form.codigo_postal}
                onChange={e => actualizar('codigo_postal', e.target.value)}
                placeholder="CP"
                className="input-base"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="text-sm text-ink-200 block mb-1">Teléfono</label>
              <input
                type="tel"
                value={form.telefono}
                onChange={e => actualizar('telefono', e.target.value)}
                placeholder="Teléfono"
                className="input-base"
              />
            </div>
            <div>
              <label className="text-sm text-ink-200 block mb-1">Email</label>
              <input
                type="email"
                value={form.email}
                onChange={e => actualizar('email', e.target.value)}
                placeholder="correo@ejemplo.com"
                className="input-base"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4 pt-4 border-t border-ink-700">
            <div>
              <label className="text-sm text-ink-200 block mb-1">Técnico asignado</label>
              <input
                type="text"
                value={usuario?.nombre || ''}
                className="input-base opacity-70"
                readOnly
              />
            </div>
            <div>
              <label className="text-sm text-ink-200 block mb-1">Estado del reporte</label>
              <input
                type="text"
                value={reporteId ? 'En proceso' : 'Borrador'}
                className="input-base opacity-70"
                readOnly
              />
            </div>
          </div>
        </div>
      )}

      {/* ======= PASO 2: DATOS UPS ======= */}
      {paso === 2 && (
        <div className="card">
          <h2 className="font-semibold text-ink-50 mb-4">Seleccionar equipo UPS</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {equiposUPS.map(e => (
              <button
                key={e.id}
                type="button"
                onClick={() => elegirUPS(e.id)}
                className={`text-left p-4 border rounded-xl transition ${
                  form.ups_id === e.id
                    ? 'bg-brand-900/50 border-brand-400'
                    : 'bg-ink-900 border-ink-700 hover:border-ink-500'
                }`}
              >
                <div className="text-brand-300 font-bold">{e.id}</div>
                <div className="font-semibold text-ink-100">{e.marca} {e.modelo}</div>
                <div className="text-sm text-ink-300">{e.kva} KVA · {e.area}</div>
                <div className="text-xs text-ink-400 mt-1">S/N: {e.numero_serie}</div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* ======= PASO 3: INSTALACION ELECTRICA ======= */}
      {paso === 3 && (
        <div className="card">
          <h2 className="font-semibold text-ink-50 mb-4">Instalación eléctrica</h2>
          <h3 className="text-sm font-medium text-brand-200 mb-2">Cableado</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-5">
            <FieldInput label="Calibre cable entrada *" value={form.calibre_cable_entrada}
                        onChange={v => actualizar('calibre_cable_entrada', v)} placeholder="Ej. 4 AWG" />
            <FieldInput label="Distancia tablero → UPS *" value={form.distancia_tablero_ups}
                        onChange={v => actualizar('distancia_tablero_ups', v)} placeholder="Ej. 12 m" />
            <FieldInput label="Calibre cable salida" value={form.calibre_cable_salida}
                        onChange={v => actualizar('calibre_cable_salida', v)} placeholder="Calibre" />
            <FieldInput label="Distancia UPS → tablero" value={form.distancia_ups_tablero}
                        onChange={v => actualizar('distancia_ups_tablero', v)} placeholder="Metros" />
            <FieldInput label="Interruptor entrada" value={form.interruptor_entrada}
                        onChange={v => actualizar('interruptor_entrada', v)} placeholder="Ej. SACE Tmax ABB" />
            <FieldInput label="Interruptor salida" value={form.interruptor_salida}
                        onChange={v => actualizar('interruptor_salida', v)} placeholder="Descripción" />
          </div>

          <h3 className="text-sm font-medium text-brand-200 mb-2">Voltajes de entrada (V)</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-5">
            <FieldInput label="F1-F2" value={form.voltaje_entrada_f1f2} onChange={v => actualizar('voltaje_entrada_f1f2', v)} placeholder="220 V" type="number" />
            <FieldInput label="F1-N"  value={form.voltaje_entrada_f1n}  onChange={v => actualizar('voltaje_entrada_f1n', v)}  placeholder="127 V" type="number" />
            <FieldInput label="F2-N"  value={form.voltaje_entrada_f2n}  onChange={v => actualizar('voltaje_entrada_f2n', v)}  placeholder="127 V" type="number" />
            <FieldInput label="F1-T"  value={form.voltaje_entrada_f1t}  onChange={v => actualizar('voltaje_entrada_f1t', v)}  placeholder="127 V" type="number" />
            <FieldInput label="F2-T"  value={form.voltaje_entrada_f2t}  onChange={v => actualizar('voltaje_entrada_f2t', v)}  placeholder="127 V" type="number" />
            <FieldInput label="N-T"   value={form.voltaje_entrada_nt}   onChange={v => actualizar('voltaje_entrada_nt', v)}   placeholder="0 V"   type="number" />
          </div>

          <h3 className="text-sm font-medium text-brand-200 mb-2">Voltajes de salida (V)</h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <FieldInput label="F1-F2" value={form.voltaje_salida_f1f2} onChange={v => actualizar('voltaje_salida_f1f2', v)} placeholder="220 V" type="number" />
            <FieldInput label="F1-N"  value={form.voltaje_salida_f1n}  onChange={v => actualizar('voltaje_salida_f1n', v)}  placeholder="127 V" type="number" />
            <FieldInput label="F2-N"  value={form.voltaje_salida_f2n}  onChange={v => actualizar('voltaje_salida_f2n', v)}  placeholder="127 V" type="number" />
            <FieldInput label="F1-T"  value={form.voltaje_salida_f1t}  onChange={v => actualizar('voltaje_salida_f1t', v)}  placeholder="127 V" type="number" />
            <FieldInput label="F2-T"  value={form.voltaje_salida_f2t}  onChange={v => actualizar('voltaje_salida_f2t', v)}  placeholder="127 V" type="number" />
            <FieldInput label="N-T"   value={form.voltaje_salida_nt}   onChange={v => actualizar('voltaje_salida_nt', v)}   placeholder="0 V"   type="number" />
          </div>
        </div>
      )}

      {/* ======= PASO 4: MEDICIONES Y CHECKLIST ======= */}
      {paso === 4 && (
        <>
          <div className="card">
            <h2 className="font-semibold text-ink-50 mb-4">Mediciones generales</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <FieldInput label="Corriente entrada (A)" value={form.corriente_entrada} onChange={v => actualizar('corriente_entrada', v)} type="number" />
              <FieldInput label="Corriente salida (A)"  value={form.corriente_salida}  onChange={v => actualizar('corriente_salida', v)}  type="number" />
              <FieldInput label="Frecuencia (Hz)"       value={form.frecuencia}        onChange={v => actualizar('frecuencia', v)}        type="number" />
              <FieldInput label="Carga (%)"             value={form.porcentaje_carga}  onChange={v => actualizar('porcentaje_carga', v)}  type="number" />
              <FieldInput label="No. baterías"          value={form.numero_baterias}   onChange={v => actualizar('numero_baterias', v)}   type="number" />
              <FieldInput label="Voltaje banco (V)"     value={form.voltaje_banco}     onChange={v => actualizar('voltaje_banco', v)}     type="number" />
              <FieldInput label="Autonomía (min)"       value={form.autonomia_minutos} onChange={v => actualizar('autonomia_minutos', v)} type="number" />
              <FieldInput label="Temperatura (°C)"      value={form.temperatura}       onChange={v => actualizar('temperatura', v)}       type="number" />
            </div>
          </div>

          <div className="card">
            <h2 className="font-semibold text-ink-50 mb-2">Checklist de verificación</h2>
            <p className="text-xs text-ink-400 mb-4">
              Marca cada ítem como Correcto, Incorrecto o No aplica.
            </p>

            {categoriasChecklist.map(cat => (
              <div key={cat.id} className="mb-5">
                <div className="bg-brand-900/40 border border-brand-700/40 px-3 py-1.5 rounded text-sm font-semibold text-brand-200 mb-2">
                  {cat.nombre}
                </div>
                <div className="flex flex-col gap-1.5">
                  {cat.items.map(it => {
                    const r = respuestas[it.id] || {};
                    return (
                      <div key={it.id} className="flex flex-col sm:flex-row sm:items-center gap-2 bg-ink-900 border border-ink-700 rounded-lg px-3 py-2">
                        <div className="flex-1 text-sm text-ink-100">{it.descripcion}</div>
                        <div className="flex gap-1">
                          <OpcionBtn val={r.resultado} esActivo={r.resultado === 'correcto'}
                                     onClick={() => marcarItem(it.id, 'correcto')}
                                     color="green" texto="✓ OK" />
                          <OpcionBtn val={r.resultado} esActivo={r.resultado === 'incorrecto'}
                                     onClick={() => marcarItem(it.id, 'incorrecto')}
                                     color="red" texto="✗ Falla" />
                          <OpcionBtn val={r.resultado} esActivo={r.resultado === 'no_aplica'}
                                     onClick={() => marcarItem(it.id, 'no_aplica')}
                                     color="gray" texto="N/A" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

            <button onClick={guardarChecklist} className="btn-secondary text-sm mt-2">
              Guardar avance del checklist
            </button>
          </div>

          <div className="card">
            <h2 className="font-semibold text-ink-50 mb-2">Observaciones y recomendaciones</h2>
            <div className="flex flex-col gap-4">
              <div>
                <label className="text-sm text-ink-200 block mb-1">Observaciones técnicas</label>
                <textarea
                  rows={3}
                  value={form.observaciones}
                  onChange={e => actualizar('observaciones', e.target.value)}
                  className="input-base resize-none"
                  placeholder="Detalle de lo observado durante el mantenimiento..."
                />
              </div>
              <div>
                <label className="text-sm text-ink-200 block mb-1">Recomendaciones</label>
                <textarea
                  rows={3}
                  value={form.recomendaciones}
                  onChange={e => actualizar('recomendaciones', e.target.value)}
                  className="input-base resize-none"
                  placeholder="Recomendaciones para el próximo mantenimiento..."
                />
              </div>
            </div>
          </div>
        </>
      )}

      {/* ======= PASO 5: FOTOS Y FIRMAS ======= */}
      {paso === 5 && (
        <>
          <div className="card">
            <h2 className="font-semibold text-ink-50 mb-4">Evidencias fotográficas</h2>
            <p className="text-xs text-ink-400 mb-4">
              Captura una fotografía en cada momento del mantenimiento.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {['antes', 'durante', 'despues'].map(momento => (
                <PhotoCapture
                  key={momento}
                  titulo={ETIQUETAS_MOMENTO[momento]}
                  valorInicial={fotos[momento]}
                  onCapturar={base64 => subirFoto(momento, base64)}
                  onEliminar={() => setFotos(prev => ({ ...prev, [momento]: null }))}
                />
              ))}
            </div>
          </div>

          <div className="card">
            <h2 className="font-semibold text-ink-50 mb-4">Firmas digitales</h2>
            <p className="text-xs text-ink-400 mb-4">
              Captura las 4 firmas requeridas en el panel táctil.
            </p>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {ROLES_FIRMANTE.map(rol => (
                <SignaturePad
                  key={rol}
                  titulo={ETIQUETAS_ROL_FIRMANTE[rol]}
                  nombreInicial={firmas[rol]?.nombre || ''}
                  puestoInicial={firmas[rol]?.puesto || ''}
                  valorInicial={null}
                  onGuardar={(b64, nombre, puesto) => guardarFirma(rol, b64, nombre, puesto)}
                />
              ))}
            </div>
          </div>

          <div className="card bg-brand-900/20 border-brand-700/40">
            <h2 className="font-semibold text-ink-50 mb-2">Finalizar reporte</h2>
            <p className="text-sm text-ink-300 mb-4">
              Al finalizar, el sistema generará el PDF institucional con todos los datos, fotografías y firmas.
            </p>
            <button
              onClick={finalizarYDescargar}
              className="btn-primary flex items-center gap-2"
            >
              <FileDown size={18} /> Generar PDF y finalizar
            </button>
          </div>
        </>
      )}

      {/* Navegacion entre pasos */}
      <div className="flex justify-between gap-2 pt-2">
        <button
          onClick={retroceder}
          disabled={paso === 1}
          className="btn-secondary flex items-center gap-1"
        >
          <ChevronLeft size={18} /> Anterior
        </button>

        <button
          onClick={guardarReporte}
          disabled={guardando || !reporteId}
          className="btn-secondary flex items-center gap-1"
        >
          <Save size={16} /> Guardar
        </button>

        {paso < 5 && (
          <button
            onClick={avanzar}
            disabled={guardando}
            className="btn-primary flex items-center gap-1"
          >
            {guardando ? 'Guardando...' : 'Siguiente'} <ChevronRight size={18} />
          </button>
        )}
      </div>
    </div>
  );
}

// ---------- Subcomponentes ----------

function FieldInput({ label, value, onChange, placeholder, type = 'text' }) {
  return (
    <div>
      <label className="text-sm text-ink-200 block mb-1">{label}</label>
      <input
        type={type}
        step={type === 'number' ? '0.01' : undefined}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="input-base"
      />
    </div>
  );
}

function OpcionBtn({ esActivo, onClick, color, texto }) {
  const colores = {
    green: esActivo ? 'bg-green-700 text-white border-green-500' : 'bg-ink-800 text-ink-300 border-ink-600 hover:bg-green-900/40',
    red:   esActivo ? 'bg-red-700 text-white border-red-500'     : 'bg-ink-800 text-ink-300 border-ink-600 hover:bg-red-900/40',
    gray:  esActivo ? 'bg-ink-600 text-white border-ink-400'     : 'bg-ink-800 text-ink-300 border-ink-600 hover:bg-ink-700'
  };
  return (
    <button
      type="button"
      onClick={onClick}
      className={`text-xs font-semibold px-2.5 py-1 rounded border transition ${colores[color]}`}
    >
      {texto}
    </button>
  );
}
