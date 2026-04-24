// =====================================================================
// CONTROLADOR DE AUTENTICACION
// Implementa RF-002 (login seguro), RF-003 (redireccion por rol)
// y RNF-005 (JWT + bcrypt cost 10).
// =====================================================================

const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/database');

/**
 * POST /api/auth/login
 * Body: { usuario, password, rol_solicitado }
 * Respuesta: { token, usuario: { id, nombre, usuario, rol, iniciales } }
 */
async function login(req, res) {
  try {
    const { usuario, password, rol_solicitado } = req.body;

    if (!usuario || !password) {
      return res.status(400).json({
        error: 'Datos incompletos',
        mensaje: 'Ingresa usuario y contrasena.'
      });
    }

    // Busca el usuario
    const [filas] = await pool.query(
      'SELECT id, nombre, usuario, password_hash, rol, iniciales, activo ' +
      'FROM usuarios WHERE usuario = ? LIMIT 1',
      [usuario]
    );

    if (filas.length === 0) {
      return res.status(401).json({
        error: 'Credenciales invalidas',
        mensaje: 'Usuario o contrasena incorrectos.'
      });
    }

    const u = filas[0];

    if (!u.activo) {
      return res.status(403).json({
        error: 'Cuenta desactivada',
        mensaje: 'Tu cuenta esta desactivada. Contacta al administrador.'
      });
    }

    // Verifica el rol solicitado contra el rol real
    if (rol_solicitado && rol_solicitado !== u.rol) {
      return res.status(403).json({
        error: 'Rol incorrecto',
        mensaje: 'Tu cuenta no tiene el rol seleccionado. Selecciona el rol correcto.'
      });
    }

    // Verifica contrasena
    const passwordOk = await bcrypt.compare(password, u.password_hash);
    if (!passwordOk) {
      return res.status(401).json({
        error: 'Credenciales invalidas',
        mensaje: 'Usuario o contrasena incorrectos.'
      });
    }

    // Genera JWT
    const token = jwt.sign(
      {
        id: u.id,
        usuario: u.usuario,
        nombre: u.nombre,
        rol: u.rol,
        iniciales: u.iniciales
      },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '8h' }
    );

    res.json({
      token,
      usuario: {
        id: u.id,
        nombre: u.nombre,
        usuario: u.usuario,
        rol: u.rol,
        iniciales: u.iniciales
      }
    });
  } catch (err) {
    console.error('[auth/login]', err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
}

/**
 * POST /api/auth/logout — sin estado, el cliente borra el token
 */
async function logout(req, res) {
  res.json({ mensaje: 'Sesion cerrada correctamente.' });
}

/**
 * GET /api/auth/me — devuelve el usuario autenticado
 */
async function me(req, res) {
  try {
    const [filas] = await pool.query(
      'SELECT id, nombre, usuario, rol, iniciales FROM usuarios WHERE id = ? AND activo = 1',
      [req.usuario.id]
    );
    if (filas.length === 0) {
      return res.status(404).json({ error: 'Usuario no encontrado' });
    }
    res.json({ usuario: filas[0] });
  } catch (err) {
    console.error('[auth/me]', err);
    res.status(500).json({ error: 'Error en el servidor' });
  }
}

module.exports = { login, logout, me };
