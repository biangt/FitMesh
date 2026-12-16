/** @fileoverview Capa "route": todo lo del alumno sobre sí mismo ("mi plan", "mi historial", "mis datos"). */

const { Router } = require('express');
const c = require('../controllers/seguimiento.controller');
const { requireAuth } = require('../middlewares/auth');
const { requireAgrupacionActiva } = require('../middlewares/agrupacionActiva');
const { requireRole } = require('../middlewares/roles');

/** @type {import('express').Router} */
const router = Router();
router.use(requireAuth, requireRole('atleta'), requireAgrupacionActiva);

router.get('/plan', c.miPlan);
router.post('/sesiones/:id', c.registrar);   // { estado: 'hecha' | 'omitida', comentario }
router.get('/historial', c.historial);
router.get('/medidas', c.medidas);
router.post('/medidas', c.guardarMedida);
router.get('/perfil', c.perfil);               // fecha de nacimiento, altura, alimentación, patologías
router.put('/perfil', c.guardarPerfil);

module.exports = router;
