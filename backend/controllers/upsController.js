// =====================================================================
// CONTROLADOR DEL CATALOGO DE EQUIPOS UPS
// Implementa HU-008 — Gestion del catalogo (solo administrador).
// =====================================================================

const { pool } = require('../config/database');

/**
 * GET /api/ups — Lista todos los equipos UPS activos (consulta publica
 * para ambos roles, se usa al crear reportes).
 */
async function listar(req, res) {
  try {
    const { solo_activos } = req.query;
    let sql = 'SELECT u.*, c.numero AS contrato_numero ' +
              'FROM ups_equipos u ' +
              'LEFT JOIN contratos c ON u.contrato_id = c.id';
    const params = [];
    if (solo_activos === 'true') {
      sql += ' WHERE u.activo = 1';
    }
    sql += ' ORDER BY u.id ASC';
    const [filas] = await pool.query(sql, params);
    res.json({ equipos: filas });
  } catch (err) {
    console.error('[ups/listar]', err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
}

/**
 * GET /api/ups/:id — Ficha tecnica de un equipo
 */
async function obtener(req, res) {
  try {
    const [filas] = await pool.query(
      'SELECT u.*, c.numero AS contrato_numero ' +
      'FROM ups_equipos u ' +
      'LEFT JOIN contratos c ON u.contrato_id = c.id ' +
      'WHERE u.id = ?',
      [req.params.id]
    );
    if (filas.length === 0) {
      return res.status(404).json({ error: 'Equipo UPS no encontrado' });
    }
    res.json({ equipo: filas[0] });
  } catch (err) {
    console.error('[ups/obtener]', err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
}

/**
 * POST /api/ups — Alta de nuevo equipo (solo administrador)
 */
async function crear(req, res) {
  try {
    const {
      id, modelo, marca, numero_serie, kva, area,
      ubicacion, tipo_ups, contrato_id
    } = req.body;

    if (!id || !modelo || !marca || !numero_serie || !kva || !area) {
      return res.status(400).json({
        error: 'Datos incompletos',
        mensaje: 'ID, modelo, marca, numero de serie, KVA y area son obligatorios.'
      });
    }

    await pool.query(
      'INSERT INTO ups_equipos (id, modelo, marca, numero_serie, kva, area, ubicacion, tipo_ups, contrato_id, activo) ' +
      'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)',
      [id, modelo, marca, numero_serie, kva, area, ubicacion || null,
       tipo_ups || 'Doble conversion online', contrato_id || null]
    );

    res.status(201).json({ mensaje: 'Equipo registrado correctamente.', id });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        error: 'ID duplicado',
        mensaje: 'Ya existe un equipo con ese ID.'
      });
    }
    console.error('[ups/crear]', err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
}

/**
 * PUT /api/ups/:id — Editar datos de un equipo (solo administrador)
 */
async function editar(req, res) {
  try {
    const { id } = req.params;
    const {
      modelo, marca, numero_serie, kva, area,
      ubicacion, tipo_ups, contrato_id
    } = req.body;

    const campos = [];
    const valores = [];

    if (modelo)       { campos.push('modelo = ?');       valores.push(modelo); }
    if (marca)        { campos.push('marca = ?');        valores.push(marca); }
    if (numero_serie) { campos.push('numero_serie = ?'); valores.push(numero_serie); }
    if (kva)          { campos.push('kva = ?');          valores.push(kva); }
    if (area)         { campos.push('area = ?');         valores.push(area); }
    if (ubicacion !== undefined) { campos.push('ubicacion = ?'); valores.push(ubicacion); }
    if (tipo_ups)     { campos.push('tipo_ups = ?');     valores.push(tipo_ups); }
    if (contrato_id !== undefined) { campos.push('contrato_id = ?'); valores.push(contrato_id); }

    if (campos.length === 0) {
      return res.status(400).json({ error: 'Sin cambios que aplicar' });
    }

    valores.push(id);

    const [result] = await pool.query(
      'UPDATE ups_equipos SET ' + campos.join(', ') + ' WHERE id = ?',
      valores
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Equipo no encontrado' });
    }

    res.json({ mensaje: 'Equipo actualizado correctamente.' });
  } catch (err) {
    console.error('[ups/editar]', err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
}

/**
 * PATCH /api/ups/:id/status — Activar o dar de baja equipo
 */
async function cambiarEstado(req, res) {
  try {
    const { id } = req.params;
    const { activo } = req.body;

    const [result] = await pool.query(
      'UPDATE ups_equipos SET activo = ? WHERE id = ?',
      [activo ? 1 : 0, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Equipo no encontrado' });
    }

    res.json({ mensaje: 'Estado actualizado.' });
  } catch (err) {
    console.error('[ups/cambiarEstado]', err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
}

/**
 * GET /api/ups/:id/history — Historial de reportes de un equipo
 */
async function historial(req, res) {
  try {
    const [filas] = await pool.query(
      'SELECT r.id, r.folio, r.tipo, r.fecha_servicio, r.estado, u.nombre AS tecnico ' +
      'FROM reportes r ' +
      'JOIN usuarios u ON r.tecnico_id = u.id ' +
      'WHERE r.ups_id = ? ' +
      'ORDER BY r.fecha_servicio DESC, r.id DESC',
      [req.params.id]
    );
    res.json({ reportes: filas });
  } catch (err) {
    console.error('[ups/historial]', err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
}

module.exports = { listar, obtener, crear, editar, cambiarEstado, historial };
