// =====================================================================
// RUTAS DE FIRMAS DIGITALES
// =====================================================================

const router = require('express').Router();
const { guardar, listar, eliminar } = require('../controllers/signaturesController');
const { autenticar } = require('../middleware/auth');

router.use(autenticar);

router.post   ('/',            guardar);
router.get    ('/:reporteId',  listar);
router.delete ('/:id',         eliminar);

module.exports = router;
