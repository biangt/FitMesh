/** @fileoverview Capa "controller": traduce entre HTTP y el service de alumnos. */

const service = require('../services/alumnos.service');

/**
 * Envuelve un controller asíncrono para que los errores lleguen al errorHandler.
 * @param {Function} fn
 * @returns {import('express').RequestHandler}
 */
const manejar = (fn) => async (req, res, next) => { try { await fn(req, res); } catch (e) { next(e); } };

/**
 * GET /api/alumnos?vista=: lista de alumnos según la vista.
 * @type {import('express').RequestHandler}
 */
exports.listar = manejar(async (req, res) => {
  res.json({ alumnos: await service.listar(req.user.id, req.query.vista) });
});
/**
 * POST /:id/asignarme: el profe toma a ese alumno.
 * @type {import('express').RequestHandler}
 */
exports.asignarme = manejar(async (req, res) => {
  await service.asignarme(req.user.id, Number(req.params.id));
  res.json({ ok: true });
});
/**
 * POST /:id/soltar: el profe se desvincula del alumno.
 * @type {import('express').RequestHandler}
 */
exports.soltar = manejar(async (req, res) => {
  await service.soltar(req.user.id, Number(req.params.id));
  res.json({ ok: true });
});
/**
 * POST /:id/archivar
 * @type {import('express').RequestHandler}
 */
exports.archivar = manejar(async (req, res) => {
  await service.archivar(req.user.id, Number(req.params.id));
  res.json({ ok: true });
});
/**
 * POST /:id/desarchivar
 * @type {import('express').RequestHandler}
 */
exports.desarchivar = manejar(async (req, res) => {
  await service.desarchivar(req.user.id, Number(req.params.id));
  res.json({ ok: true });
});
/**
 * POST /:id/cuota con { estado }.
 * @type {import('express').RequestHandler}
 */
exports.cuota = manejar(async (req, res) => {
  await service.marcarCuota(req.user.id, Number(req.params.id), req.body?.estado);
  res.json({ ok: true });
});
/**
 * GET /:id/ficha: ficha completa del alumno.
 * @type {import('express').RequestHandler}
 */
exports.ficha = manejar(async (req, res) => res.json(await service.ficha(req.user.id, Number(req.params.id))));
/**
 * GET /seguimiento?soloComentarios=1: sesiones marcadas por los alumnos del profe.
 * @type {import('express').RequestHandler}
 */
exports.seguimiento = manejar(async (req, res) =>
  res.json({ sesiones: await service.seguimientoGeneral(req.user.id, req.query.soloComentarios === '1') }));
