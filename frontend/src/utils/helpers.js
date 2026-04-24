// =====================================================================
// HELPERS — Funciones utilitarias compartidas
// =====================================================================

/**
 * Formatea una fecha ISO a dd/MM/yy
 */
export function formatFecha(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yy = String(d.getFullYear()).slice(-2);
  return `${dd}/${mm}/${yy}`;
}

/**
 * Formatea una fecha ISO al estilo largo espanol
 */
export function formatFechaLarga(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('es-MX',
    { day: '2-digit', month: 'long', year: 'numeric' });
}

/**
 * Extrae el mensaje util de un error de axios
 */
export function getErrorMessage(err) {
  return err?.response?.data?.mensaje
      || err?.response?.data?.error
      || err?.message
      || 'Error desconocido';
}

/**
 * Descarga un blob como archivo
 */
export function descargarBlob(blob, nombreArchivo) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombreArchivo;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * Capitaliza primera letra
 */
export function capitalizar(texto) {
  if (!texto) return '';
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/**
 * Genera iniciales a partir de un nombre completo
 */
export function generarIniciales(nombre) {
  if (!nombre) return '??';
  const partes = nombre.trim().split(' ').filter(Boolean);
  return ((partes[0]?.[0] || '') + (partes[1]?.[0] || '')).toUpperCase();
}

/**
 * Etiqueta legible del rol firmante
 */
export const ETIQUETAS_ROL_FIRMANTE = {
  area_usuaria:        'Área usuaria',
  supervisor_contrato: 'Supervisor del contrato',
  tecnico:             'Técnico responsable',
  admin_contrato:      'Administrador del contrato'
};

/**
 * Etiqueta legible del resultado del checklist
 */
export const ETIQUETAS_RESULTADO = {
  correcto:    'Correcto',
  incorrecto:  'Incorrecto',
  no_aplica:   'No aplica'
};

/**
 * Etiqueta legible del momento de una foto
 */
export const ETIQUETAS_MOMENTO = {
  antes:   'Antes',
  durante: 'Durante',
  despues: 'Después'
};
