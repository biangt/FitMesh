// Capa "controller": traduce entre HTTP y el service del alumno.
const service = require('../services/seguimiento.service');

const manejar = (fn) => (req, res, next) => {
  try { fn(req, res); } catch (e) { next(e); }
};

exports.miPlan = manejar((req, res) => res.json(service.miPlan(req.user.id)));
exports.registrar = manejar((req, res) => {
  service.registrar(req.user.id, Number(req.params.id), req.body || {});
  res.json({ ok: true });
});
exports.historial = manejar((req, res) => res.json({ sesiones: service.historial(req.user.id) }));
exports.medidas = manejar((req, res) => res.json(service.medidas(req.user.id)));
exports.guardarMedida = manejar((req, res) => {
  service.guardarMedida(req.user.id, req.body || {});
  res.status(201).json(service.medidas(req.user.id));
});
exports.perfil = manejar((req, res) => res.json({ perfil: service.perfil(req.user.id) }));
exports.guardarPerfil = manejar((req, res) => {
  service.guardarPerfil(req.user.id, req.body || {});
  res.json({ perfil: service.perfil(req.user.id) });
});
