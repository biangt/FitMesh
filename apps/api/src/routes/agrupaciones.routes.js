/** @fileoverview Capa "route": solo el superadmin gestiona agrupaciones. */

const { Router } = require('express');
const controller = require('../controllers/agrupaciones.controller');
const { requireAuth } = require('../middlewares/auth');
const { requireRole } = require('../middlewares/roles');

/** @type {import('express').Router} */
const router = Router();

router.use(requireAuth, requireRole('superadmin'));

router.get('/', controller.listar);
router.post('/', controller.crear);
router.get('/planes', controller.planes);                  // planes de suscripción disponibles (va antes de /:id)
router.post('/:id/suspender', controller.suspender);
router.post('/:id/reactivar', controller.reactivar);
router.post('/:id/renovar', controller.renovar);           // { venceEl }
router.post('/:id/plan', controller.cambiarPlan);          // { planId } (queda en el historial)
router.post('/:id/cupos', controller.agregarCupos);        // { cantidad, desde?, hasta, monto?, nota? }
router.get('/:id/historial', controller.historial);        // cupos extra y cambios de plan

module.exports = router;
