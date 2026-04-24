// =====================================================================
// RUTAS DE FOTOGRAFIAS
// =====================================================================

const router = require('express').Router();
const { subir, subirBase64, listar, eliminar } = require('../controllers/photosController');
const { autenticar } = require('../middleware/auth');
const upload = require('../middleware/upload');

router.use(autenticar);

router.post   ('/upload',        upload.single('foto'), subir);
router.post   ('/base64',        subirBase64);             // para camara HTML
router.get    ('/:reporteId',    listar);
router.delete ('/:id',           eliminar);

module.exports = router;
