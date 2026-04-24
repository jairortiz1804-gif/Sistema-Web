// =====================================================================
// CONTROLADOR DEL CHECKLIST
// Implementa RF-007 (presentar checklist), RF-008/RF-009 (admin configura).
// Los cambios al checklist no afectan reportes ya generados (se guarda
// el texto del item en checklist_respuestas).
// =====================================================================

const { pool } = require('../config/database');

/**
 * GET /api/checklist — Devuelve todas las categorias con sus items activos,
 * estructurado para el frontend.
 */
async function obtener(req, res) {
  try {
    const [categorias] = await pool.query(
      'SELECT * FROM checklist_categorias WHERE activo = 1 ORDER BY orden ASC'
    );
    const [items] = await pool.query(
      'SELECT * FROM checklist_items WHERE activo = 1 ORDER BY categoria_id, orden ASC'
    );

    const estructura = categorias.map(cat => ({
      id: cat.id,
      nombre: cat.nombre,
      orden: cat.orden,
      items: items.filter(it => it.categoria_id === cat.id)
    }));

    res.json({ categorias: estructura });
  } catch (err) {
    console.error('[checklist/obtener]', err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
}

/**
 * GET /api/checklist/admin — Para el administrador: incluye items inactivos.
 */
async function obtenerAdmin(req, res) {
  try {
    const [categorias] = await pool.query(
      'SELECT * FROM checklist_categorias ORDER BY orden ASC'
    );
    const [items] = await pool.query(
      'SELECT * FROM checklist_items ORDER BY categoria_id, orden ASC'
    );

    const estructura = categorias.map(cat => ({
      id: cat.id,
      nombre: cat.nombre,
      orden: cat.orden,
      activo: !!cat.activo,
      items: items.filter(it => it.categoria_id === cat.id).map(it => ({
        ...it,
        activo: !!it.activo
      }))
    }));

    res.json({ categorias: estructura });
  } catch (err) {
    console.error('[checklist/obtenerAdmin]', err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
}

/**
 * POST /api/checklist/items — Crea un nuevo item (solo administrador)
 */
async function crearItem(req, res) {
  try {
    const { categoria_id, descripcion, orden } = req.body;

    if (!categoria_id || !descripcion) {
      return res.status(400).json({
        error: 'Datos incompletos',
        mensaje: 'Categoria y descripcion son obligatorios.'
      });
    }

    // Si no se indica el orden, lo coloca al final
    let ordenFinal = orden;
    if (!ordenFinal) {
      const [max] = await pool.query(
        'SELECT MAX(orden) AS m FROM checklist_items WHERE categoria_id = ?',
        [categoria_id]
      );
      ordenFinal = (max[0].m || 0) + 1;
    }

    const [result] = await pool.query(
      'INSERT INTO checklist_items (categoria_id, descripcion, orden, activo) VALUES (?, ?, ?, 1)',
      [categoria_id, descripcion, ordenFinal]
    );

    res.status(201).json({
      id: result.insertId,
      categoria_id,
      descripcion,
      orden: ordenFinal,
      activo: true
    });
  } catch (err) {
    console.error('[checklist/crearItem]', err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
}

/**
 * PUT /api/checklist/items/:id — Edita un item
 */
async function editarItem(req, res) {
  try {
    const { id } = req.params;
    const { descripcion, orden, categoria_id } = req.body;

    const campos = [];
    const valores = [];
    if (descripcion)  { campos.push('descripcion = ?');  valores.push(descripcion); }
    if (orden !== undefined) { campos.push('orden = ?'); valores.push(orden); }
    if (categoria_id) { campos.push('categoria_id = ?'); valores.push(categoria_id); }

    if (campos.length === 0) {
      return res.status(400).json({ error: 'Sin cambios que aplicar' });
    }
    valores.push(id);

    const [result] = await pool.query(
      'UPDATE checklist_items SET ' + campos.join(', ') + ' WHERE id = ?',
      valores
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Item no encontrado' });
    }

    res.json({ mensaje: 'Item actualizado correctamente.' });
  } catch (err) {
    console.error('[checklist/editarItem]', err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
}

/**
 * DELETE /api/checklist/items/:id — Soft delete (desactiva el item).
 * No se borra realmente para preservar integridad de reportes previos.
 */
async function eliminarItem(req, res) {
  try {
    const { id } = req.params;
    const [result] = await pool.query(
      'UPDATE checklist_items SET activo = 0 WHERE id = ?',
      [id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Item no encontrado' });
    }
    res.json({ mensaje: 'Item desactivado correctamente.' });
  } catch (err) {
    console.error('[checklist/eliminarItem]', err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
}

/**
 * POST /api/checklist/responses — Guarda las respuestas del checklist
 * para un reporte.
 * Body: { reporte_id, respuestas: [{ item_id, resultado, observacion }] }
 */
async function guardarRespuestas(req, res) {
  const conn = await pool.getConnection();
  try {
    const { reporte_id, respuestas } = req.body;

    if (!reporte_id || !Array.isArray(respuestas) || respuestas.length === 0) {
      return res.status(400).json({
        error: 'Datos incompletos',
        mensaje: 'Se requieren reporte_id y un arreglo de respuestas.'
      });
    }

    // Verifica que el reporte exista y sea del tecnico
    const [rep] = await conn.query(
      'SELECT tecnico_id FROM reportes WHERE id = ?',
      [reporte_id]
    );
    if (rep.length === 0) {
      return res.status(404).json({ error: 'Reporte no encontrado' });
    }
    if (req.usuario.rol === 'tecnico' && rep[0].tecnico_id !== req.usuario.id) {
      return res.status(403).json({ error: 'Acceso denegado' });
    }

    await conn.beginTransaction();

    // Borra respuestas previas
    await conn.query('DELETE FROM checklist_respuestas WHERE reporte_id = ?', [reporte_id]);

    // Obtiene los textos actuales del checklist para snapshot
    const [items] = await conn.query(
      'SELECT i.id, i.descripcion, c.nombre AS categoria ' +
      'FROM checklist_items i ' +
      'JOIN checklist_categorias c ON i.categoria_id = c.id'
    );
    const mapItems = new Map(items.map(i => [i.id, i]));

    // Inserta cada respuesta con snapshot del texto
    for (const r of respuestas) {
      const item = mapItems.get(Number(r.item_id));
      if (!item) continue;
      if (!['correcto', 'incorrecto', 'no_aplica'].includes(r.resultado)) continue;

      await conn.query(
        'INSERT INTO checklist_respuestas ' +
        '(reporte_id, item_id, item_texto, categoria_texto, resultado, observacion) ' +
        'VALUES (?, ?, ?, ?, ?, ?)',
        [reporte_id, r.item_id, item.descripcion, item.categoria, r.resultado, r.observacion || null]
      );
    }

    await conn.commit();
    res.json({ mensaje: 'Respuestas guardadas correctamente.', total: respuestas.length });
  } catch (err) {
    await conn.rollback();
    console.error('[checklist/guardarRespuestas]', err);
    res.status(500).json({ error: 'Error en el servidor' });
  } finally {
    conn.release();
  }
}

/**
 * GET /api/checklist/responses/:reporteId — Lee las respuestas de un reporte
 */
async function obtenerRespuestas(req, res) {
  try {
    const [filas] = await pool.query(
      'SELECT * FROM checklist_respuestas WHERE reporte_id = ? ORDER BY id',
      [req.params.reporteId]
    );
    res.json({ respuestas: filas });
  } catch (err) {
    console.error('[checklist/obtenerRespuestas]', err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
}

module.exports = {
  obtener, obtenerAdmin, crearItem, editarItem, eliminarItem,
  guardarRespuestas, obtenerRespuestas
};
