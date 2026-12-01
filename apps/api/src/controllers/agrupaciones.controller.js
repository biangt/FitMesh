// Capa "controller": traduce entre HTTP y el service.
const agrupacionesService = require('../services/agrupaciones.service');

async function crear(req, res, next) {
  try {
    const agrupacion = await agrupacionesService.crear(req.body, req.user.id);
    res.status(201).json({ agrupacion });
  } catch (error) {
    next(error);
  }
}

async function listar(req, res, next) {
  try {
    res.json({ agrupaciones: await agrupacionesService.listar() });
  } catch (error) {
    next(error);
  }
}

const manejar = (fn) => async (req, res, next) => { try { await fn(req, res); } catch (e) { next(e); } };
const svc = agrupacionesService;

module.exports = {
  crear, listar,
  planes: manejar(async (req, res) => res.json({ planes: await svc.planesDisponibles() })),
  suspender: manejar(async (req, res) => res.json({ agrupacion: await svc.suspender(req.params.id) })),
  reactivar: manejar(async (req, res) => res.json({ agrupacion: await svc.reactivar(req.params.id) })),
  renovar: manejar(async (req, res) => res.json({ agrupacion: await svc.renovar(req.params.id, req.body || {}) })),
  cambiarPlan: manejar(async (req, res) => res.json({ agrupacion: await svc.cambiarPlan(req.params.id, req.body || {}, req.user.id) })),
  agregarCupos: manejar(async (req, res) => res.status(201).json({ agrupacion: await svc.agregarCupos(req.params.id, req.body || {}, req.user.id) })),
  historial: manejar(async (req, res) => res.json(await svc.historial(req.params.id))),
};
