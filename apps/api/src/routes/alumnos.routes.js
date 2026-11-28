// Capa "route": alumnos de la agrupación, vistos por el profesor.
const { Router } = require('express');
const c = require('../controllers/alumnos.controller');
const { requireAuth } = require('../middlewares/auth');
const { requireRole } = require('../middlewares/roles');

const router = Router();
router.use(requireAuth, requireRole('entrenador'));

router.get('/', c.listar); // ?vista=sin-asignar para el panel general; por defecto, "mis alumnos"
router.post('/:id/asignarme', c.asignarme);
router.post('/:id/soltar', c.soltar);
router.post('/:id/cuota', c.cuota);

module.exports = router;
