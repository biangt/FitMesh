/** @fileoverview Capa "controller": traduce entre HTTP y el service de ejercicios. */

const service = require('../services/ejercicios.service');

/** Envuelve un controller asíncrono para que los errores lleguen al errorHandler. */
const manejar = (fn) => async (req, res, next) => { try { await fn(req, res); } catch (e) { next(e); } };

/**
 * GET /api/ejercicios
 * @type {import('express').RequestHandler}
 */
exports.listar = manejar(async (req, res) => res.json({ ejercicios: await service.listar(req.user.id) }));
/**
 * POST /api/ejercicios (201).
 * @type {import('express').RequestHandler}
 */
exports.crear = manejar(async (req, res) => res.status(201).json({ ejercicio: await service.crear(req.user.id, req.body || {}) }));
/**
 * DELETE /api/ejercicios/:id: lo archiva, no lo borra.
 * @type {import('express').RequestHandler}
 */
exports.archivar = manejar(async (req, res) => {
  await service.archivar(req.user.id, Number(req.params.id));
  res.json({ ok: true });
});
