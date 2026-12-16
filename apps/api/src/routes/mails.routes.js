/** @fileoverview Capa "route": el superadmin ve el registro de mails. */

const { Router } = require('express');
const { requireAuth } = require('../middlewares/auth');
const { requireRole } = require('../middlewares/roles');
const mails = require('../models/mails.model');

/** @type {import('express').Router} */
const router = Router();
router.use(requireAuth, requireRole('superadmin'));

/** Devuelve el registro de mails. */
router.get('/', async (req, res, next) => {
  try {
    res.json({ mails: (await mails.listar()).map((m) => ({ id: m.id, para: m.para, asunto: m.asunto, tipo: m.tipo, texto: m.texto, estado: m.estado, error: m.error, creadoEn: m.creado_en })) });
  } catch (e) { next(e); }
});

/** Corre la revisión de avisos automáticos ahora mismo (sirve para probar sin esperar) */
router.post('/avisos', async (req, res, next) => {
  try { res.json({ enviados: await require('../services/avisos.service').revisar() }); } catch (e) { next(e); }
});

module.exports = router;
