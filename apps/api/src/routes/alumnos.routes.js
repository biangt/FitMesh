// Capa "route": alumnos de la agrupación, vistos por el profesor.
const { Router } = require('express');
const c = require('../controllers/alumnos.controller');
const { requireAuth } = require('../middlewares/auth');
const { requireAgrupacionActiva } = require('../middlewares/agrupacionActiva');
const { requireRole } = require('../middlewares/roles');

const router = Router();
router.use(requireAuth, requireRole('entrenador'), requireAgrupacionActiva);

router.get('/', c.listar); // ?vista=sin-asignar para el panel general; por defecto, "mis alumnos"
router.get('/seguimiento', c.seguimiento); // lo que completaron y comentaron mis alumnos
router.get('/:id/ficha', c.ficha);         // ficha del alumno (solo su profe asignado)
router.post('/:id/asignarme', c.asignarme);
router.post('/:id/soltar', c.soltar);
router.post('/:id/cuota', c.cuota);

module.exports = router;
