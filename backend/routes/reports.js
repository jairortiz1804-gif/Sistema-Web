// =====================================================================
// RUTAS DE REPORTES
// Ambos roles autenticados; control de acceso por rol dentro del controller.
// =====================================================================

const router = require('express').Router();
const {
  listar, obtener, crear, actualizar, cambiarEstado, estadisticas
} = require('../controllers/reportsController');
const { autenticar } = require('../middleware/auth');

router.use(autenticar);

router.get   ('/dashboard/stats', estadisticas);   // KPIs del dashboard
router.get   ('/',                listar);         // listar con filtros
router.get   ('/:id',             obtener);        // reporte completo
router.post  ('/',                crear);          // nuevo reporte (genera folio)
router.put   ('/:id',             actualizar);     // editar datos
router.patch ('/:id/estado',      cambiarEstado);  // cambiar estado

module.exports = router;
