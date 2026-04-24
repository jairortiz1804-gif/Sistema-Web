// =====================================================================
// CONTROLADOR DE FIRMAS DIGITALES
// Implementa RF-006 (firmas de 4 responsables) y HU-005.
// Las firmas llegan como base64 PNG desde Canvas API del frontend
// y se guardan directamente en la base de datos.
// =====================================================================

const { pool } = require('../config/database');

const ROLES_VALIDOS = ['area_usuaria', 'supervisor_contrato', 'tecnico', 'admin_contrato'];

/**
 * POST /api/signatures — Guarda una firma digital
 * Body: { reporte_id, rol_firmante, nombre_firmante, puesto_firmante, firma_base64 }
 */
async function guardar(req, res) {
  try {
    const { reporte_id, rol_firmante, nombre_firmante, puesto_firmante, firma_base64 } = req.body;

    if (!reporte_id || !rol_firmante || !nombre_firmante || !firma_base64) {
      return res.status(400).json({
        error: 'Datos incompletos',
        mensaje: 'Todos los campos son obligatorios (excepto puesto).'
      });
    }

    if (!ROLES_VALIDOS.includes(rol_firmante)) {
      return res.status(400).json({
        error: 'Rol firmante invalido',
        mensaje: 'Rol debe ser: area_usuaria, supervisor_contrato, tecnico o admin_contrato.'
      });
    }

    // Verifica formato base64
    if (!firma_base64.startsWith('data:image/')) {
      return res.status(400).json({
        error: 'Formato invalido',
        mensaje: 'La firma debe ser un data URL base64 valido.'
      });
    }

    // Verifica propiedad del reporte
    const [rep] = await pool.query(
      'SELECT tecnico_id FROM reportes WHERE id = ?',
      [reporte_id]
    );
    if (rep.length === 0) {
      return res.status(404).json({ error: 'Reporte no encontrado' });
    }
    if (req.usuario.rol === 'tecnico' && rep[0].tecnico_id !== req.usuario.id) {
      return res.status(403).json({ error: 'Acceso denegado' });
    }

    // Si ya existe la firma para ese rol, la reemplaza
    const [previa] = await pool.query(
      'SELECT id FROM firmas_digitales WHERE reporte_id = ? AND rol_firmante = ?',
      [reporte_id, rol_firmante]
    );

    if (previa.length > 0) {
      await pool.query(
        'UPDATE firmas_digitales SET nombre_firmante = ?, puesto_firmante = ?, ' +
        'firma_base64 = ?, fecha_firma = CURRENT_TIMESTAMP WHERE id = ?',
        [nombre_firmante, puesto_firmante || null, firma_base64, previa[0].id]
      );
      return res.json({ id: previa[0].id, mensaje: 'Firma actualizada correctamente.' });
    }

    const [result] = await pool.query(
      'INSERT INTO firmas_digitales (reporte_id, rol_firmante, nombre_firmante, puesto_firmante, firma_base64) ' +
      'VALUES (?, ?, ?, ?, ?)',
      [reporte_id, rol_firmante, nombre_firmante, puesto_firmante || null, firma_base64]
    );

    res.status(201).json({
      id: result.insertId,
      mensaje: 'Firma guardada correctamente.'
    });
  } catch (err) {
    console.error('[signatures/guardar]', err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
}

/**
 * GET /api/signatures/:reporteId — Devuelve todas las firmas de un reporte
 * Nota: por defecto no incluye firma_base64 para ahorrar ancho de banda.
 * Pasa ?incluir_imagen=true para incluirla.
 */
async function listar(req, res) {
  try {
    const incluirImagen = req.query.incluir_imagen === 'true';
    const columnas = incluirImagen
      ? 'id, rol_firmante, nombre_firmante, puesto_firmante, firma_base64, fecha_firma'
      : 'id, rol_firmante, nombre_firmante, puesto_firmante, fecha_firma';

    const [filas] = await pool.query(
      'SELECT ' + columnas + ' FROM firmas_digitales WHERE reporte_id = ?',
      [req.params.reporteId]
    );
    res.json({ firmas: filas });
  } catch (err) {
    console.error('[signatures/listar]', err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
}

/**
 * DELETE /api/signatures/:id — Elimina una firma (para volver a capturar)
 */
async function eliminar(req, res) {
  try {
    const [filas] = await pool.query(
      'SELECT f.id, r.tecnico_id ' +
      'FROM firmas_digitales f ' +
      'JOIN reportes r ON f.reporte_id = r.id ' +
      'WHERE f.id = ?',
      [req.params.id]
    );
    if (filas.length === 0) {
      return res.status(404).json({ error: 'Firma no encontrada' });
    }
    if (req.usuario.rol === 'tecnico' && filas[0].tecnico_id !== req.usuario.id) {
      return res.status(403).json({ error: 'Acceso denegado' });
    }

    await pool.query('DELETE FROM firmas_digitales WHERE id = ?', [req.params.id]);
    res.json({ mensaje: 'Firma eliminada.' });
  } catch (err) {
    console.error('[signatures/eliminar]', err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
}

module.exports = { guardar, listar, eliminar };
