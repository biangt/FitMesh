// Capa "route": plantillas de plan reutilizables de la agrupación.
const { Router } = require('express');
const c = require('../controllers/plantillas.controller');
const { requireAuth } = require('../middlewares/auth');
const { requireRole } = require('../middlewares/roles');

const router = Router();
router.use(requireAuth, requireRole('entrenador'));

router.get('/', c.listar);
router.post('/', c.crear);
router.get('/:id', c.obtener);
router.put('/:id', c.guardar);
router.delete('/:id', c.eliminar);

module.exports = router;
