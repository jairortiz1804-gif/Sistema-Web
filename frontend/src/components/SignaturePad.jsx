// =====================================================================
// SIGNATURE PAD — Captura de firma digital con Canvas API
// Implementa RF-006 (firma digital de 4 responsables) sin librerias
// externas, usando solo la Canvas API nativa del navegador.
// Soporta mouse y touch (tablet).
// =====================================================================

import { useRef, useEffect, useState } from 'react';
import { Trash2, Check } from 'lucide-react';

export default function SignaturePad({
  titulo = 'Firma',
  valorInicial = null,   // data URL base64 de firma ya guardada
  onGuardar,              // (firmaBase64, nombre, puesto) => void
  onEliminar,             // () => void
  nombreInicial = '',
  puestoInicial = ''
}) {
  const canvasRef = useRef(null);
  const [dibujando, setDibujando]     = useState(false);
  const [hayTrazo,  setHayTrazo]      = useState(!!valorInicial);
  const [nombre,    setNombre]        = useState(nombreInicial);
  const [puesto,    setPuesto]        = useState(puestoInicial);

  // Prepara el canvas al montar
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Ajusta la resolucion del canvas al tamano fisico
    const resize = () => {
      const ratio = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      canvas.width  = rect.width  * ratio;
      canvas.height = rect.height * ratio;
      const ctx = canvas.getContext('2d');
      ctx.scale(ratio, ratio);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth   = 2.5;
      ctx.lineCap     = 'round';
      ctx.lineJoin    = 'round';

      // Si hay una firma cargada, la dibuja
      if (valorInicial) {
        const img = new Image();
        img.onload = () => ctx.drawImage(img, 0, 0, rect.width, rect.height);
        img.src = valorInicial;
      }
    };

    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [valorInicial]);

  function getCoords(e) {
    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();
    const clientX = e.touches ? e.touches[0].clientX : e.clientX;
    const clientY = e.touches ? e.touches[0].clientY : e.clientY;
    return {
      x: clientX - rect.left,
      y: clientY - rect.top
    };
  }

  function iniciarDibujo(e) {
    e.preventDefault();
    const { x, y } = getCoords(e);
    const ctx = canvasRef.current.getContext('2d');
    ctx.beginPath();
    ctx.moveTo(x, y);
    setDibujando(true);
  }

  function dibujar(e) {
    if (!dibujando) return;
    e.preventDefault();
    const { x, y } = getCoords(e);
    const ctx = canvasRef.current.getContext('2d');
    ctx.lineTo(x, y);
    ctx.stroke();
    if (!hayTrazo) setHayTrazo(true);
  }

  function terminarDibujo() {
    setDibujando(false);
  }

  function limpiar() {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHayTrazo(false);
    if (onEliminar) onEliminar();
  }

  function guardar() {
    if (!hayTrazo) {
      alert('Por favor captura la firma antes de guardar.');
      return;
    }
    if (!nombre.trim()) {
      alert('Por favor ingresa el nombre del firmante.');
      return;
    }
    const base64 = canvasRef.current.toDataURL('image/png');
    onGuardar(base64, nombre.trim(), puesto.trim());
  }

  return (
    <div className="bg-ink-800 border border-ink-700 rounded-xl p-4 flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-ink-100">{titulo}</h3>
        {valorInicial && <Check size={18} className="text-green-400" />}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <input
          type="text"
          placeholder="Nombre del firmante *"
          value={nombre}
          onChange={e => setNombre(e.target.value)}
          className="input-base text-sm"
        />
        <input
          type="text"
          placeholder="Puesto / Cargo"
          value={puesto}
          onChange={e => setPuesto(e.target.value)}
          className="input-base text-sm"
        />
      </div>

      {/* Canvas de firma */}
      <div className="relative bg-ink-950 border-2 border-dashed border-ink-600 rounded-lg h-36 sm:h-40 overflow-hidden">
        <canvas
          ref={canvasRef}
          className="w-full h-full touch-none cursor-crosshair"
          onMouseDown={iniciarDibujo}
          onMouseMove={dibujar}
          onMouseUp={terminarDibujo}
          onMouseLeave={terminarDibujo}
          onTouchStart={iniciarDibujo}
          onTouchMove={dibujar}
          onTouchEnd={terminarDibujo}
        />
        {!hayTrazo && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none text-ink-400 text-sm">
            Firme aquí con el dedo o el mouse
          </div>
        )}
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={limpiar}
          className="btn-secondary flex items-center gap-1 text-sm"
          disabled={!hayTrazo}
        >
          <Trash2 size={16} /> Borrar
        </button>
        <button
          type="button"
          onClick={guardar}
          className="btn-primary flex items-center gap-1 text-sm flex-1 justify-center"
          disabled={!hayTrazo}
        >
          <Check size={16} /> Guardar firma
        </button>
      </div>
    </div>
  );
}
