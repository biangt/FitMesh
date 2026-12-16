/** @fileoverview Capa "route": solicitudes de ingreso a una agrupación. */

const { Router } = require('express');
const c = require('../controllers/membresias.controller');
const { requireAuth } = require('../middlewares/auth');
const { requireRole } = require('../middlewares/roles');

/** @type {import('express').Router} */
const router = Router();
router.use(requireAuth);

router.post('/solicitar', requireRole('entrenador', 'atleta'), c.solicitar);
router.post('/dueno', requireRole('entrenador'), c.reclamarDueno); // usar el código de dueño desde una cuenta ya creada
router.delete('/mia', c.cancelar);
router.post('/salir', requireRole('entrenador', 'atleta'), c.salir); // dejar la agrupación (la persona dueña no puede)
router.get('/pendientes', requireRole('entrenador'), c.pendientes);
router.get('/profesores', requireRole('entrenador'), c.profesores); // panel de profesores con su cantidad de alumnos
router.get('/mi-agrupacion', requireRole('entrenador'), c.miAgrupacion); // código de invitación y cantidad de profesores
router.post('/:id/aprobar', requireRole('entrenador'), c.aprobar);
router.post('/:id/rechazar', requireRole('entrenador'), c.rechazar);

module.exports = router;
