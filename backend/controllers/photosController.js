// =====================================================================
// CONTROLADOR DE FOTOGRAFIAS
// Implementa RF-005 (captura en 3 momentos) y HU-004.
// Las fotos se reciben como archivo multipart y se guardan en disco.
// Alternativamente, se pueden guardar como base64 desde Canvas.
// =====================================================================

const path = require('path');
const fs = require('fs');
const { pool } = require('../config/database');

const CARPETA_FOTOS = path.join(__dirname, '..', 'uploads', 'photos');

/**
 * POST /api/photos/upload — Sube una foto multipart
 * Body form-data: reporte_id, momento, foto (file)
 */
async function subir(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({
        error: 'Sin archivo',
        mensaje: 'Debes adjuntar una fotografia.'
      });
    }

    const { reporte_id, momento } = req.body;

    if (!reporte_id || !momento) {
      return res.status(400).json({
        error: 'Datos incompletos',
        mensaje: 'Se requieren reporte_id y momento (antes/durante/despues).'
      });
    }

    if (!['antes', 'durante', 'despues'].includes(momento)) {
      return res.status(400).json({
        error: 'Momento invalido',
        mensaje: 'Momento debe ser: antes, durante o despues.'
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

    // Si ya existe una foto para ese momento, la reemplaza
    const [previa] = await pool.query(
      'SELECT id, archivo_path FROM fotografias WHERE reporte_id = ? AND momento = ?',
      [reporte_id, momento]
    );
    if (previa.length > 0) {
      const rutaPrevia = path.join(CARPETA_FOTOS, path.basename(previa[0].archivo_path));
      if (fs.existsSync(rutaPrevia)) {
        fs.unlinkSync(rutaPrevia);
      }
      await pool.query('DELETE FROM fotografias WHERE id = ?', [previa[0].id]);
    }

    const archivoPath = '/uploads/photos/' + req.file.filename;
    const [result] = await pool.query(
      'INSERT INTO fotografias (reporte_id, momento, archivo_path, mime_type, tamano_bytes) ' +
      'VALUES (?, ?, ?, ?, ?)',
      [reporte_id, momento, archivoPath, req.file.mimetype, req.file.size]
    );

    res.status(201).json({
      id: result.insertId,
      reporte_id,
      momento,
      archivo_path: archivoPath,
      mensaje: 'Fotografia subida correctamente.'
    });
  } catch (err) {
    console.error('[photos/subir]', err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
}

/**
 * POST /api/photos/base64 — Sube una foto como base64 (desde camara del navegador)
 * Body JSON: { reporte_id, momento, imagen_base64 }
 */
async function subirBase64(req, res) {
  try {
    const { reporte_id, momento, imagen_base64 } = req.body;

    if (!reporte_id || !momento || !imagen_base64) {
      return res.status(400).json({ error: 'Datos incompletos' });
    }

    if (!['antes', 'durante', 'despues'].includes(momento)) {
      return res.status(400).json({ error: 'Momento invalido' });
    }

    // Verifica propiedad
    const [rep] = await pool.query(
      'SELECT tecnico_id FROM reportes WHERE id = ?',
      [reporte_id]
    );
    if (rep.length === 0) return res.status(404).json({ error: 'Reporte no encontrado' });
    if (req.usuario.rol === 'tecnico' && rep[0].tecnico_id !== req.usuario.id) {
      return res.status(403).json({ error: 'Acceso denegado' });
    }

    // Decodifica base64
    const match = imagen_base64.match(/^data:image\/(jpeg|jpg|png|webp);base64,(.+)$/);
    if (!match) {
      return res.status(400).json({
        error: 'Formato invalido',
        mensaje: 'La imagen debe ser un data URL base64 valido.'
      });
    }

    const extension = match[1] === 'jpg' ? 'jpeg' : match[1];
    const buffer = Buffer.from(match[2], 'base64');
    const nombreArchivo = 'reporte_' + reporte_id + '_' + momento + '_' + Date.now() + '.' + extension;
    const rutaAbsoluta = path.join(CARPETA_FOTOS, nombreArchivo);

    // Elimina foto previa si existe
    const [previa] = await pool.query(
      'SELECT id, archivo_path FROM fotografias WHERE reporte_id = ? AND momento = ?',
      [reporte_id, momento]
    );
    if (previa.length > 0) {
      const rutaPrevia = path.join(CARPETA_FOTOS, path.basename(previa[0].archivo_path));
      if (fs.existsSync(rutaPrevia)) fs.unlinkSync(rutaPrevia);
      await pool.query('DELETE FROM fotografias WHERE id = ?', [previa[0].id]);
    }

    fs.writeFileSync(rutaAbsoluta, buffer);

    const archivoPath = '/uploads/photos/' + nombreArchivo;
    const [result] = await pool.query(
      'INSERT INTO fotografias (reporte_id, momento, archivo_path, mime_type, tamano_bytes) ' +
      'VALUES (?, ?, ?, ?, ?)',
      [reporte_id, momento, archivoPath, 'image/' + extension, buffer.length]
    );

    res.status(201).json({
      id: result.insertId,
      archivo_path: archivoPath,
      mensaje: 'Fotografia guardada correctamente.'
    });
  } catch (err) {
    console.error('[photos/subirBase64]', err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
}

/**
 * GET /api/photos/:reporteId — Lista las fotos de un reporte
 */
async function listar(req, res) {
  try {
    const [filas] = await pool.query(
      'SELECT id, momento, archivo_path, mime_type, tamano_bytes, created_at ' +
      'FROM fotografias WHERE reporte_id = ?',
      [req.params.reporteId]
    );
    res.json({ fotos: filas });
  } catch (err) {
    console.error('[photos/listar]', err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
}

/**
 * DELETE /api/photos/:id — Elimina una foto
 */
async function eliminar(req, res) {
  try {
    const [filas] = await pool.query(
      'SELECT f.archivo_path, r.tecnico_id ' +
      'FROM fotografias f ' +
      'JOIN reportes r ON f.reporte_id = r.id ' +
      'WHERE f.id = ?',
      [req.params.id]
    );
    if (filas.length === 0) {
      return res.status(404).json({ error: 'Foto no encontrada' });
    }
    if (req.usuario.rol === 'tecnico' && filas[0].tecnico_id !== req.usuario.id) {
      return res.status(403).json({ error: 'Acceso denegado' });
    }

    const ruta = path.join(CARPETA_FOTOS, path.basename(filas[0].archivo_path));
    if (fs.existsSync(ruta)) fs.unlinkSync(ruta);

    await pool.query('DELETE FROM fotografias WHERE id = ?', [req.params.id]);
    res.json({ mensaje: 'Foto eliminada.' });
  } catch (err) {
    console.error('[photos/eliminar]', err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
}

module.exports = { subir, subirBase64, listar, eliminar };
