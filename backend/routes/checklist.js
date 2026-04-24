// =====================================================================
// RUTAS DEL CHECKLIST
// =====================================================================

const router = require('express').Router();
const {
  obtener, obtenerAdmin, crearItem, editarItem, eliminarItem,
  guardarRespuestas, obtenerRespuestas
} = require('../controllers/checklistController');
const { autenticar, requiereRol } = require('../middleware/auth');

router.use(autenticar);

router.get  ('/',                       obtener);                                  // tecnico + admin
router.get  ('/admin',                  requiereRol('administrador'), obtenerAdmin);
router.post ('/items',                  requiereRol('administrador'), crearItem);
router.put  ('/items/:id',              requiereRol('administrador'), editarItem);
router.delete('/items/:id',             requiereRol('administrador'), eliminarItem);

router.post ('/responses',              guardarRespuestas);
router.get  ('/responses/:reporteId',   obtenerRespuestas);

module.exports = router;
