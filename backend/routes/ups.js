// =====================================================================
// RUTAS DEL CATALOGO UPS
// Lectura: ambos roles. Escritura: solo administrador.
// =====================================================================

const router = require('express').Router();
const { listar, obtener, crear, editar, cambiarEstado, historial } = require('../controllers/upsController');
const { autenticar, requiereRol } = require('../middleware/auth');

router.use(autenticar);

// Ambos roles pueden consultar
router.get ('/',               listar);
router.get ('/:id',            obtener);
router.get ('/:id/history',    historial);

// Solo administrador modifica
router.post  ('/',             requiereRol('administrador'), crear);
router.put   ('/:id',          requiereRol('administrador'), editar);
router.patch ('/:id/status',   requiereRol('administrador'), cambiarEstado);

module.exports = router;
