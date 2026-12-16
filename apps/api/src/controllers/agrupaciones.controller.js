/** @fileoverview Capa "controller": traduce entre HTTP y el service. */

const agrupacionesService = require('../services/agrupaciones.service');

/**
 * POST /api/agrupaciones: da de alta una agrupación (201).
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next - Pasa el error al errorHandler.
 */
async function crear(req, res, next) {
  try {
    const agrupacion = await agrupacionesService.crear(req.body, req.user.id);
    res.status(201).json({ agrupacion });
  } catch (error) {
    next(error);
  }
}

/**
 * GET /api/agrupaciones: lista todas las agrupaciones.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next - Pasa el error al errorHandler.
 */
async function listar(req, res, next) {
  try {
    res.json({ agrupaciones: await agrupacionesService.listar() });
  } catch (error) {
    next(error);
  }
}

/**
 * Envuelve un controller asíncrono para que cualquier error llegue al errorHandler.
 * @param {Function} fn - Controller (req, res).
 * @returns {import('express').RequestHandler}
 */
const manejar = (fn) => async (req, res, next) => { try { await fn(req, res); } catch (e) { next(e); } };
const svc = agrupacionesService;

module.exports = {
  crear, listar,
  /** GET /planes: planes de suscripción disponibles. */
  planes: manejar(async (req, res) => res.json({ planes: await svc.planesDisponibles() })),
  /** POST /:id/suspender */
  suspender: manejar(async (req, res) => res.json({ agrupacion: await svc.suspender(req.params.id) })),
  /** POST /:id/reactivar */
  reactivar: manejar(async (req, res) => res.json({ agrupacion: await svc.reactivar(req.params.id) })),
  /** POST /:id/renovar con { venceEl }. */
  renovar: manejar(async (req, res) => res.json({ agrupacion: await svc.renovar(req.params.id, req.body || {}) })),
  /** POST /:id/plan con { planId }. */
  cambiarPlan: manejar(async (req, res) => res.json({ agrupacion: await svc.cambiarPlan(req.params.id, req.body || {}, req.user.id) })),
  /** POST /:id/cupos: agrega cupos extra (201). */
  agregarCupos: manejar(async (req, res) => res.status(201).json({ agrupacion: await svc.agregarCupos(req.params.id, req.body || {}, req.user.id) })),
  /** GET /:id/historial: cupos extra y cambios de plan. */
  historial: manejar(async (req, res) => res.json(await svc.historial(req.params.id))),
};
