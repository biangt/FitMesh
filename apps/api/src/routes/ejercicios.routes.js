// Capa "route": biblioteca de ejercicios de la agrupación (la usan los profesores).
const { Router } = require('express');
const c = require('../controllers/ejercicios.controller');
const { requireAuth } = require('../middlewares/auth');
const { requireRole } = require('../middlewares/roles');

const router = Router();
router.use(requireAuth, requireRole('entrenador'));

router.get('/', c.listar);
router.post('/', c.crear);
router.delete('/:id', c.archivar);

module.exports = router;
