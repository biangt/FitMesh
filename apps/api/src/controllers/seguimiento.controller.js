/** @fileoverview Capa "controller": traduce entre HTTP y el service del alumno. */

const service = require('../services/seguimiento.service');

/** Envuelve un controller asíncrono para que los errores lleguen al errorHandler. */
const manejar = (fn) => async (req, res, next) => { try { await fn(req, res); } catch (e) { next(e); } };

/**
 * GET /api/mi/plan
 * @type {import('express').RequestHandler}
 */
exports.miPlan = manejar(async (req, res) => res.json(await service.miPlan(req.user.id)));
/**
 * POST /api/mi/sesiones/:id: marca una sesión.
 * @type {import('express').RequestHandler}
 */
exports.registrar = manejar(async (req, res) => {
  await service.registrar(req.user.id, Number(req.params.id), req.body || {});
  res.json({ ok: true });
});
/**
 * GET /api/mi/historial
 * @type {import('express').RequestHandler}
 */
exports.historial = manejar(async (req, res) => res.json({ sesiones: await service.historial(req.user.id) }));
/**
 * GET /api/mi/medidas
 * @type {import('express').RequestHandler}
 */
exports.medidas = manejar(async (req, res) => res.json(await service.medidas(req.user.id)));
/**
 * POST /api/mi/medidas (201).
 * @type {import('express').RequestHandler}
 */
exports.guardarMedida = manejar(async (req, res) => {
  await service.guardarMedida(req.user.id, req.body || {});
  res.status(201).json(await service.medidas(req.user.id));
});
/**
 * GET /api/mi/perfil
 * @type {import('express').RequestHandler}
 */
exports.perfil = manejar(async (req, res) => res.json({ perfil: await service.perfil(req.user.id) }));
/**
 * PUT /api/mi/perfil
 * @type {import('express').RequestHandler}
 */
exports.guardarPerfil = manejar(async (req, res) => {
  await service.guardarPerfil(req.user.id, req.body || {});
  res.json({ perfil: await service.perfil(req.user.id) });
});
