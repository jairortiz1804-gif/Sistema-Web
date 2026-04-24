// =====================================================================
// RUTAS DE AUTENTICACION
// =====================================================================

const router = require('express').Router();
const { login, logout, me } = require('../controllers/authController');
const { autenticar } = require('../middleware/auth');

router.post('/login',  login);
router.post('/logout', logout);
router.get ('/me',     autenticar, me);

module.exports = router;
