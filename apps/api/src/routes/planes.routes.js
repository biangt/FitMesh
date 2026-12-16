/** @fileoverview Capa "route": planes individuales de los alumnos (los maneja su profesor asignado). */

const { Router } = require('express');
const c = require('../controllers/planes.controller');
const { requireAuth } = require('../middlewares/auth');
const { requireAgrupacionActiva } = require('../middlewares/agrupacionActiva');
const { requireRole } = require('../middlewares/roles');

/** @type {import('express').Router} */
const router = Router();
router.use(requireAuth, requireRole('entrenador'), requireAgrupacionActiva);

router.get('/alumno/:alumnoId', c.delAlumno);   // lista de planes del alumno + fecha de inicio sugerida
router.post('/alumno/:alumnoId', c.crear);       // copia una plantilla para ese alumno
router.get('/:id', c.obtener);
router.put('/:id', c.guardar);
router.post('/:id/activar', c.activar);          // "Asignar plan"
router.post('/:id/finalizar', c.finalizar);
router.post('/:id/cancelar', c.cancelar);       // descartar borrador o cancelar plan activo

module.exports = router;
