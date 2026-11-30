// Capa "controller": traduce entre HTTP y el service.
const agrupacionesService = require('../services/agrupaciones.service');

function crear(req, res, next) {
  try {
    const agrupacion = agrupacionesService.crear(req.body, req.user.id);
    res.status(201).json({ agrupacion });
  } catch (error) {
    next(error);
  }
}

function listar(req, res, next) {
  try {
    res.json({ agrupaciones: agrupacionesService.listar() });
  } catch (error) {
    next(error);
  }
}

const manejar = (fn) => (req, res, next) => { try { fn(req, res); } catch (e) { next(e); } };
const svc = agrupacionesService;

module.exports = {
  crear, listar,
  planes: manejar((req, res) => res.json({ planes: svc.planesDisponibles() })),
  suspender: manejar((req, res) => res.json({ agrupacion: svc.suspender(req.params.id) })),
  reactivar: manejar((req, res) => res.json({ agrupacion: svc.reactivar(req.params.id) })),
  renovar: manejar((req, res) => res.json({ agrupacion: svc.renovar(req.params.id, req.body || {}) })),
  cambiarPlan: manejar((req, res) => res.json({ agrupacion: svc.cambiarPlan(req.params.id, req.body || {}, req.user.id) })),
  agregarCupos: manejar((req, res) => res.status(201).json({ agrupacion: svc.agregarCupos(req.params.id, req.body || {}, req.user.id) })),
  historial: manejar((req, res) => res.json(svc.historial(req.params.id))),
};
