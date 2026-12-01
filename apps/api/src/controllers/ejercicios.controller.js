// Capa "controller": traduce entre HTTP y el service de ejercicios.
const service = require('../services/ejercicios.service');

const manejar = (fn) => async (req, res, next) => { try { await fn(req, res); } catch (e) { next(e); } };

exports.listar = manejar(async (req, res) => res.json({ ejercicios: await service.listar(req.user.id) }));
exports.crear = manejar(async (req, res) => res.status(201).json({ ejercicio: await service.crear(req.user.id, req.body || {}) }));
exports.archivar = manejar(async (req, res) => {
  await service.archivar(req.user.id, Number(req.params.id));
  res.json({ ok: true });
});
