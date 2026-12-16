/** @fileoverview Capa "route": define qué dirección llama a qué controller. */

const { Router } = require('express');
const controller = require('../controllers/auth.controller');
const { requireAuth } = require('../middlewares/auth');

/** @type {import('express').Router} */
const router = Router();

router.post('/register', controller.registrar);
router.post('/login', controller.login);
router.post('/olvide', controller.olvide);           // { email } -> manda el link por mail (responde siempre igual)
router.post('/restablecer', controller.restablecer); // { token, password, confirmarPassword }
router.get('/me', requireAuth, controller.yo); // solo con token válido

module.exports = router;
