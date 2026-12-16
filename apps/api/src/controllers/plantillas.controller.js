/** @fileoverview Capa "controller": traduce entre HTTP y el service de plantillas. */

const service = require('../services/plantillas.service');

/** Envuelve un controller asíncrono para que los errores lleguen al errorHandler. */
const manejar = (fn) => async (req, res, next) => { try { await fn(req, res); } catch (e) { next(e); } };
/** Toma el :id de la URL como número. */
const idDe = (req) => Number(req.params.id);

/**
 * GET /api/plantillas
 * @type {import('express').RequestHandler}
 */
exports.listar = manejar(async (req, res) => res.json({ plantillas: await service.listar(req.user.id) }));
/**
 * POST /api/plantillas con { nombre } (201).
 * @type {import('express').RequestHandler}
 */
exports.crear = manejar(async (req, res) => res.status(201).json({ id: await service.crear(req.user.id, req.body?.nombre) }));
/**
 * GET /:id
 * @type {import('express').RequestHandler}
 */
exports.obtener = manejar(async (req, res) => res.json({ plantilla: await service.obtener(req.user.id, idDe(req)) }));
/**
 * PUT /:id
 * @type {import('express').RequestHandler}
 */
exports.guardar = manejar(async (req, res) => {
  await service.guardar(req.user.id, idDe(req), req.body || {});
  res.json({ plantilla: await service.obtener(req.user.id, idDe(req)) });
});
/**
 * DELETE /:id
 * @type {import('express').RequestHandler}
 */
exports.eliminar = manejar(async (req, res) => {
  await service.eliminar(req.user.id, idDe(req));
  res.json({ ok: true });
});
