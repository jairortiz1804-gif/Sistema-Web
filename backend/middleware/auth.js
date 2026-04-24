// =====================================================================
// MIDDLEWARE DE AUTENTICACION JWT Y CONTROL DE ROLES
// =====================================================================
// Implementa RF-002 (login seguro), RF-003 (acceso por rol)
// y RNF-005 (control de acceso por roles).
// =====================================================================

const jwt = require('jsonwebtoken');
require('dotenv').config();

/**
 * Verifica que la peticion incluya un JWT valido en el header Authorization.
 * Inyecta req.usuario con { id, rol, nombre, usuario } si todo es correcto.
 */
function autenticar(req, res, next) {
  const header = req.headers.authorization;

  if (!header || !header.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'No autenticado',
      mensaje: 'Debes iniciar sesion para acceder a este recurso.'
    });
  }

  const token = header.slice(7); // Remueve "Bearer "

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.usuario = payload;
    next();
  } catch (err) {
    return res.status(401).json({
      error: 'Token invalido o expirado',
      mensaje: 'Tu sesion ha expirado. Por favor inicia sesion nuevamente.'
    });
  }
}

/**
 * Verifica que el usuario autenticado tenga el rol requerido.
 * Uso: router.get('/', autenticar, requiereRol('administrador'), handler)
 */
function requiereRol(...rolesPermitidos) {
  return (req, res, next) => {
    if (!req.usuario) {
      return res.status(401).json({ error: 'No autenticado' });
    }
    if (!rolesPermitidos.includes(req.usuario.rol)) {
      return res.status(403).json({
        error: 'Acceso denegado',
        mensaje: 'No tienes permisos para realizar esta accion.'
      });
    }
    next();
  };
}

module.exports = { autenticar, requiereRol };
