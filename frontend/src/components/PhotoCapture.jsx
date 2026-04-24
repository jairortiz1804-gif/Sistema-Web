// =====================================================================
// PHOTO CAPTURE — Captura fotografica desde camara o galeria
// Implementa RF-005 (foto en 3 momentos) usando getUserMedia API del
// navegador y fallback a input file.
// =====================================================================

import { useState, useRef } from 'react';
import { Camera, Upload, Trash2, X } from 'lucide-react';

export default function PhotoCapture({
  titulo = 'Fotografía',
  valorInicial = null,   // URL o data URL de la foto actual
  onCapturar,             // (dataUrlBase64) => void
  onEliminar              // () => void
}) {
  const [modal,   setModal]   = useState(false);
  const [stream,  setStream]  = useState(null);
  const [preview, setPreview] = useState(valorInicial);
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const inputFileRef = useRef(null);

  // Actualiza preview si cambia el valor inicial
  if (valorInicial !== preview && !modal && !stream) {
    // Solo si no hay captura activa
    setTimeout(() => setPreview(valorInicial), 0);
  }

  async function abrirCamara() {
    try {
      setModal(true);
      const s = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' } },
        audio: false
      });
      setStream(s);
      if (videoRef.current) {
        videoRef.current.srcObject = s;
      }
    } catch (err) {
      alert('No fue posible acceder a la cámara. Verifica los permisos del navegador.');
      console.error(err);
      setModal(false);
    }
  }

  function cerrarCamara() {
    if (stream) {
      stream.getTracks().forEach(t => t.stop());
      setStream(null);
    }
    setModal(false);
  }

  function tomarFoto() {
    const video  = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    canvas.width  = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
    setPreview(dataUrl);
    onCapturar(dataUrl);
    cerrarCamara();
  }

  function elegirArchivo() {
    inputFileRef.current?.click();
  }

  function procesarArchivo(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Por favor selecciona un archivo de imagen válido.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert('La imagen es muy grande (máximo 5 MB).');
      return;
    }
    const reader = new FileReader();
    reader.onload = evt => {
      const dataUrl = evt.target.result;
      setPreview(dataUrl);
      onCapturar(dataUrl);
    };
    reader.readAsDataURL(file);
  }

  function eliminar() {
    setPreview(null);
    if (onEliminar) onEliminar();
  }

  return (
    <div className="bg-ink-800 border border-ink-700 rounded-xl p-3 flex flex-col gap-2">
      <div className="text-xs uppercase tracking-wide text-brand-200 font-bold text-center bg-brand-900 py-1.5 -mx-3 -mt-3 rounded-t-xl">
        {titulo}
      </div>

      <div className="aspect-[4/3] bg-ink-950 border border-ink-600 rounded-lg overflow-hidden flex items-center justify-center relative">
        {preview ? (
          <>
            <img src={preview} alt={titulo} className="w-full h-full object-cover" />
            <button
              type="button"
              onClick={eliminar}
              className="absolute top-2 right-2 bg-red-700 hover:bg-red-600 text-white p-1.5 rounded-full shadow"
              aria-label="Eliminar foto"
            >
              <Trash2 size={14} />
            </button>
          </>
        ) : (
          <Camera size={36} className="text-ink-500" />
        )}
      </div>

      {!preview && (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={abrirCamara}
            className="btn-primary flex-1 flex items-center justify-center gap-1 text-sm py-1.5"
          >
            <Camera size={15} /> Cámara
          </button>
          <button
            type="button"
            onClick={elegirArchivo}
            className="btn-secondary flex-1 flex items-center justify-center gap-1 text-sm py-1.5"
          >
            <Upload size={15} /> Subir
          </button>
          <input
            ref={inputFileRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={procesarArchivo}
            className="hidden"
          />
        </div>
      )}

      {/* Modal de camara */}
      {modal && (
        <div className="fixed inset-0 bg-black z-50 flex flex-col">
          <div className="bg-ink-900 px-4 py-3 flex items-center justify-between">
            <h3 className="font-semibold">Capturar: {titulo}</h3>
            <button onClick={cerrarCamara} className="p-1.5 hover:bg-ink-800 rounded">
              <X size={20} />
            </button>
          </div>
          <div className="flex-1 flex items-center justify-center p-4 overflow-hidden">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="max-w-full max-h-full rounded"
            />
          </div>
          <div className="bg-ink-900 p-4 flex items-center justify-center gap-4">
            <button onClick={cerrarCamara} className="btn-secondary">
              Cancelar
            </button>
            <button onClick={tomarFoto} className="btn-primary flex items-center gap-2">
              <Camera size={18} /> Tomar foto
            </button>
          </div>
          <canvas ref={canvasRef} className="hidden" />
        </div>
      )}
    </div>
  );
}
