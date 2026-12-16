/** @fileoverview Capa "controller": traduce entre HTTP y el service de planes de alumno. */

const service = require('../services/planes.service');

/** Envuelve un controller asíncrono para que los errores lleguen al errorHandler. */
const manejar = (fn) => async (req, res, next) => { try { await fn(req, res); } catch (e) { next(e); } };
/** Toma el :id de la URL como número. */
const id = (req) => Number(req.params.id);

/**
 * GET /alumno/:alumnoId: planes de un alumno.
 * @type {import('express').RequestHandler}
 */
exports.delAlumno = manejar(async (req, res) => res.json(await service.delAlumno(req.user.id, Number(req.params.alumnoId))));
/**
 * POST /alumno/:alumnoId: copia una plantilla para el alumno (201).
 * @type {import('express').RequestHandler}
 */
exports.crear = manejar(async (req, res) =>
  res.status(201).json({ plan: await service.crearParaAlumno(req.user.id, Number(req.params.alumnoId), req.body?.plantillaId) }));
/**
 * GET /:id
 * @type {import('express').RequestHandler}
 */
exports.obtener = manejar(async (req, res) => res.json({ plan: await service.obtener(req.user.id, id(req)) }));
/**
 * PUT /:id: guarda cambios y devuelve el plan actualizado.
 * @type {import('express').RequestHandler}
 */
exports.guardar = manejar(async (req, res) => {
  await service.guardar(req.user.id, id(req), req.body || {});
  res.json({ plan: await service.obtener(req.user.id, id(req)) });
});
/**
 * POST /:id/activar con { fechaInicio }.
 * @type {import('express').RequestHandler}
 */
exports.activar = manejar(async (req, res) => {
  await service.activar(req.user.id, id(req), req.body?.fechaInicio);
  res.json({ plan: await service.obtener(req.user.id, id(req)) });
});
/**
 * POST /:id/finalizar
 * @type {import('express').RequestHandler}
 */
exports.finalizar = manejar(async (req, res) => {
  await service.finalizar(req.user.id, id(req));
  res.json({ plan: await service.obtener(req.user.id, id(req)) });
});
/**
 * POST /:id/cancelar
 * @type {import('express').RequestHandler}
 */
exports.cancelar = manejar(async (req, res) => {
  await service.cancelar(req.user.id, id(req));
  res.json({ ok: true });
});
