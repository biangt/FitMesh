// Capa "route": solo el superadmin gestiona agrupaciones.
const { Router } = require('express');
const controller = require('../controllers/agrupaciones.controller');
const { requireAuth } = require('../middlewares/auth');
const { requireRole } = require('../middlewares/roles');

const router = Router();

router.use(requireAuth, requireRole('superadmin'));

router.get('/', controller.listar);
router.post('/', controller.crear);

module.exports = router;
