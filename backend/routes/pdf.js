// =====================================================================
// RUTAS DE GENERACION DE PDF
// =====================================================================

const router = require('express').Router();
const { generar, previsualizar } = require('../controllers/pdfController');
const { autenticar } = require('../middleware/auth');

router.use(autenticar);

router.get('/:reporteId',         generar);        // descarga PDF
router.get('/:reporteId/preview', previsualizar);  // HTML preview

module.exports = router;
