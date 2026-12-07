// Capa "route": solicitudes de ingreso a una agrupación.
const { Router } = require('express');
const c = require('../controllers/membresias.controller');
const { requireAuth } = require('../middlewares/auth');
const { requireRole } = require('../middlewares/roles');

const router = Router();
router.use(requireAuth);

router.post('/solicitar', requireRole('entrenador', 'atleta'), c.solicitar);
router.post('/dueno', requireRole('entrenador'), c.reclamarDueno); // usar el código de dueño desde una cuenta ya creada
router.delete('/mia', c.cancelar);
router.get('/pendientes', requireRole('entrenador'), c.pendientes);
router.post('/:id/aprobar', requireRole('entrenador'), c.aprobar);
router.post('/:id/rechazar', requireRole('entrenador'), c.rechazar);

module.exports = router;
