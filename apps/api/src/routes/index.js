/** @fileoverview Router principal: monta cada grupo de rutas bajo /api. */

const { Router } = require('express');

/** @type {import('express').Router} */
const router = Router();

/** Chequeo de que la API está viva (lo pueden usar los monitores). */
router.get('/health', (req, res) => {
  res.json({ ok: true, servicio: 'fitmesh-api' });
});

// Montar acá los routers a medida que se creen:
router.use('/auth', require('./auth.routes'));
router.use('/agrupaciones', require('./agrupaciones.routes'));
router.use('/membresias', require('./membresias.routes'));
router.use('/alumnos', require('./alumnos.routes'));
router.use('/ejercicios', require('./ejercicios.routes'));
router.use('/plantillas', require('./plantillas.routes'));
router.use('/planes', require('./planes.routes'));
router.use('/mi', require('./seguimiento.routes'));
router.use('/mails', require('./mails.routes'));
// router.use('/usuarios', require('./usuarios.routes'));
// router.use('/plantillas', require('./plantillas.routes'));
// router.use('/planes-alumno', require('./planesAlumno.routes'));
// router.use('/sesiones', require('./sesiones.routes'));

module.exports = router;
