// Capa "controller": traduce entre HTTP y el service de ejercicios.
const service = require('../services/ejercicios.service');

const manejar = (fn) => (req, res, next) => {
  try { fn(req, res); } catch (e) { next(e); }
};

exports.listar = manejar((req, res) => res.json({ ejercicios: service.listar(req.user.id) }));
exports.crear = manejar((req, res) => res.status(201).json({ ejercicio: service.crear(req.user.id, req.body || {}) }));
exports.archivar = manejar((req, res) => {
  service.archivar(req.user.id, Number(req.params.id));
  res.json({ ok: true });
});
