// =====================================================================
// RUTAS DE GESTION DE USUARIOS (TECNICOS)
// Todas requieren rol administrador (RF-004).
// =====================================================================

const router = require('express').Router();
const { listarTodos, crear, editar, cambiarEstado } = require('../controllers/usersController');
const { autenticar, requiereRol } = require('../middleware/auth');

// Todas las rutas requieren autenticacion
router.use(autenticar);

router.get   ('/',            requiereRol('administrador'), listarTodos);
router.post  ('/',            requiereRol('administrador'), crear);
router.put   ('/:id',         requiereRol('administrador'), editar);
router.patch ('/:id/status',  requiereRol('administrador'), cambiarEstado);

module.exports = router;
