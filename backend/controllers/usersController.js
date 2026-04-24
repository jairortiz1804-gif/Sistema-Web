// =====================================================================
// CONTROLADOR DE USUARIOS (TECNICOS Y ADMINISTRADORES)
// Implementa RF-004 y HU-008 — CRUD de cuentas (solo administrador).
// =====================================================================

const bcrypt = require('bcryptjs');
const { pool } = require('../config/database');

/**
 * GET /api/users — Lista todos los tecnicos y administradores con el
 * conteo de reportes de cada uno.
 */
async function listarTodos(req, res) {
  try {
    const [filas] = await pool.query(
      'SELECT u.id, u.nombre, u.usuario, u.rol, u.iniciales, u.activo, ' +
      '       (SELECT COUNT(*) FROM reportes r WHERE r.tecnico_id = u.id) AS total_reportes ' +
      'FROM usuarios u ' +
      'ORDER BY u.rol DESC, u.nombre ASC'
    );
    res.json({ usuarios: filas });
  } catch (err) {
    console.error('[users/listar]', err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
}

/**
 * POST /api/users — Crea un nuevo tecnico (o administrador)
 * Body: { nombre, usuario, password, rol, iniciales }
 */
async function crear(req, res) {
  try {
    const { nombre, usuario, password, rol, iniciales } = req.body;

    if (!nombre || !usuario || !password || !rol) {
      return res.status(400).json({
        error: 'Datos incompletos',
        mensaje: 'Nombre, usuario, contrasena y rol son obligatorios.'
      });
    }

    if (!['tecnico', 'administrador'].includes(rol)) {
      return res.status(400).json({ error: 'Rol invalido' });
    }

    if (password.length < 6) {
      return res.status(400).json({
        error: 'Contrasena debil',
        mensaje: 'La contrasena debe tener al menos 6 caracteres.'
      });
    }

    // Genera iniciales automaticamente si no se proveen
    let inic = iniciales;
    if (!inic) {
      const partes = nombre.trim().split(' ').filter(Boolean);
      inic = ((partes[0] || '')[0] || '') + ((partes[1] || '')[0] || '');
      inic = inic.toUpperCase();
    }

    const hash = await bcrypt.hash(password, 10);

    const [result] = await pool.query(
      'INSERT INTO usuarios (nombre, usuario, password_hash, rol, iniciales, activo) ' +
      'VALUES (?, ?, ?, ?, ?, 1)',
      [nombre, usuario, hash, rol, inic]
    );

    res.status(201).json({
      id: result.insertId,
      nombre, usuario, rol, iniciales: inic, activo: true
    });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({
        error: 'Usuario duplicado',
        mensaje: 'Ya existe un usuario con ese nombre de usuario.'
      });
    }
    console.error('[users/crear]', err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
}

/**
 * PUT /api/users/:id — Edita nombre, usuario, rol, iniciales o contrasena
 */
async function editar(req, res) {
  try {
    const { id } = req.params;
    const { nombre, usuario, rol, iniciales, password } = req.body;

    const campos = [];
    const valores = [];

    if (nombre)     { campos.push('nombre = ?');     valores.push(nombre); }
    if (usuario)    { campos.push('usuario = ?');    valores.push(usuario); }
    if (rol)        { campos.push('rol = ?');        valores.push(rol); }
    if (iniciales)  { campos.push('iniciales = ?');  valores.push(iniciales); }
    if (password) {
      if (password.length < 6) {
        return res.status(400).json({ error: 'Contrasena muy corta' });
      }
      const hash = await bcrypt.hash(password, 10);
      campos.push('password_hash = ?');
      valores.push(hash);
    }

    if (campos.length === 0) {
      return res.status(400).json({ error: 'Sin cambios que aplicar' });
    }

    valores.push(id);

    const [result] = await pool.query(
      'UPDATE usuarios SET ' + campos.join(', ') + ' WHERE id = ?',
      valores
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    res.json({ mensaje: 'Usuario actualizado correctamente.' });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ error: 'Nombre de usuario ya en uso' });
    }
    console.error('[users/editar]', err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
}

/**
 * PATCH /api/users/:id/status — Activa o desactiva una cuenta
 */
async function cambiarEstado(req, res) {
  try {
    const { id } = req.params;
    const { activo } = req.body;

    if (typeof activo !== 'boolean') {
      return res.status(400).json({ error: 'Campo activo debe ser booleano' });
    }

    const [result] = await pool.query(
      'UPDATE usuarios SET activo = ? WHERE id = ?',
      [activo ? 1 : 0, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }

    res.json({ mensaje: 'Estado actualizado correctamente.' });
  } catch (err) {
    console.error('[users/cambiarEstado]', err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
}

module.exports = { listarTodos, crear, editar, cambiarEstado };
