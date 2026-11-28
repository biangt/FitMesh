// Capa "route": define qué dirección llama a qué controller.
const { Router } = require('express');
const controller = require('../controllers/auth.controller');
const { requireAuth } = require('../middlewares/auth');

const router = Router();

router.post('/register', controller.registrar);
router.post('/login', controller.login);
router.get('/me', requireAuth, controller.yo); // solo con token válido

module.exports = router;
