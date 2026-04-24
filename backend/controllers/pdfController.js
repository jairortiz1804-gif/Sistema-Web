// =====================================================================
// CONTROLADOR DE GENERACION DE PDF
// Implementa RF-010/RF-011 (generacion automatica del PDF institucional)
// y RNF-010 (fidelidad al formato del Hospital General de Mexico).
// Usa Puppeteer para renderizar HTML/CSS a PDF con alta fidelidad.
// =====================================================================

const path = require('path');
const fs = require('fs');
const { pool } = require('../config/database');
const { generarHtmlReporte, generarPdfDesdeHtml } = require('../utils/pdfGenerator');

const CARPETA_PDFS = path.join(__dirname, '..', 'uploads', 'pdfs');
if (!fs.existsSync(CARPETA_PDFS)) {
  fs.mkdirSync(CARPETA_PDFS, { recursive: true });
}

/**
 * GET /api/pdf/:reporteId — Genera (o regenera) el PDF del reporte y
 * lo envia como attachment.
 */
async function generar(req, res) {
  try {
    const { reporteId } = req.params;

    // 1. Carga todos los datos del reporte
    const datos = await cargarDatosCompletos(reporteId);
    if (!datos) {
      return res.status(404).json({ error: 'Reporte no encontrado' });
    }

    // 2. Control de acceso
    if (req.usuario.rol === 'tecnico' && datos.reporte.tecnico_id !== req.usuario.id) {
      return res.status(403).json({
        error: 'Acceso denegado',
        mensaje: 'Solo puedes generar el PDF de tus propios reportes.'
      });
    }

    // 3. Genera el HTML institucional
    const html = generarHtmlReporte(datos);

    // 4. Convierte a PDF
    const nombreArchivo = 'reporte_' + datos.reporte.folio + '.pdf';
    const rutaPdf = path.join(CARPETA_PDFS, nombreArchivo);
    await generarPdfDesdeHtml(html, rutaPdf);

    // 5. Marca el reporte como pdf_generado
    await pool.query(
      'UPDATE reportes SET pdf_generado = 1, pdf_path = ? WHERE id = ?',
      ['/uploads/pdfs/' + nombreArchivo, reporteId]
    );

    // 6. Envia el archivo
    res.download(rutaPdf, nombreArchivo);
  } catch (err) {
    console.error('[pdf/generar]', err);
    res.status(500).json({
      error: 'Error al generar el PDF',
      mensaje: err.message
    });
  }
}

/**
 * GET /api/pdf/:reporteId/preview — Devuelve el HTML del reporte
 * (util para preview antes de generar el PDF).
 */
async function previsualizar(req, res) {
  try {
    const { reporteId } = req.params;
    const datos = await cargarDatosCompletos(reporteId);
    if (!datos) {
      return res.status(404).json({ error: 'Reporte no encontrado' });
    }
    if (req.usuario.rol === 'tecnico' && datos.reporte.tecnico_id !== req.usuario.id) {
      return res.status(403).json({ error: 'Acceso denegado' });
    }

    const html = generarHtmlReporte(datos);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(html);
  } catch (err) {
    console.error('[pdf/previsualizar]', err);
    res.status(500).json({ error: 'Error al generar la vista previa' });
  }
}

/**
 * Auxiliar: carga TODOS los datos relacionados a un reporte para el PDF
 */
async function cargarDatosCompletos(reporteId) {
  const [reportes] = await pool.query(
    'SELECT r.*, ' +
    '       u.modelo AS ups_modelo, u.marca AS ups_marca, u.numero_serie AS ups_serie, ' +
    '       u.kva AS ups_kva, u.area AS ups_area, u.ubicacion AS ups_ubicacion, u.tipo_ups AS ups_tipo, ' +
    '       t.nombre AS tecnico_nombre, t.iniciales AS tecnico_iniciales, ' +
    '       c.numero AS contrato_numero, c.cliente AS contrato_cliente, c.empresa AS contrato_empresa ' +
    'FROM reportes r ' +
    'JOIN ups_equipos u ON r.ups_id = u.id ' +
    'JOIN usuarios t ON r.tecnico_id = t.id ' +
    'LEFT JOIN contratos c ON r.contrato_id = c.id ' +
    'WHERE r.id = ?',
    [reporteId]
  );
  if (reportes.length === 0) return null;

  const [checklist] = await pool.query(
    'SELECT * FROM checklist_respuestas WHERE reporte_id = ? ORDER BY categoria_texto, id',
    [reporteId]
  );

  const [fotos] = await pool.query(
    'SELECT momento, archivo_path FROM fotografias WHERE reporte_id = ?',
    [reporteId]
  );

  const [firmas] = await pool.query(
    'SELECT rol_firmante, nombre_firmante, puesto_firmante, firma_base64, fecha_firma ' +
    'FROM firmas_digitales WHERE reporte_id = ?',
    [reporteId]
  );

  return { reporte: reportes[0], checklist, fotos, firmas };
}

module.exports = { generar, previsualizar };
