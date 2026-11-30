// Capa "controller": traduce entre HTTP y el service de planes de alumno.
const service = require('../services/planes.service');

const manejar = (fn) => (req, res, next) => {
  try { fn(req, res); } catch (e) { next(e); }
};
const id = (req) => Number(req.params.id);

exports.delAlumno = manejar((req, res) => res.json(service.delAlumno(req.user.id, Number(req.params.alumnoId))));
exports.crear = manejar((req, res) =>
  res.status(201).json({ plan: service.crearParaAlumno(req.user.id, Number(req.params.alumnoId), req.body?.plantillaId) }));
exports.obtener = manejar((req, res) => res.json({ plan: service.obtener(req.user.id, id(req)) }));
exports.guardar = manejar((req, res) => {
  service.guardar(req.user.id, id(req), req.body || {});
  res.json({ plan: service.obtener(req.user.id, id(req)) });
});
exports.activar = manejar((req, res) => {
  service.activar(req.user.id, id(req), req.body?.fechaInicio);
  res.json({ plan: service.obtener(req.user.id, id(req)) });
});
exports.finalizar = manejar((req, res) => {
  service.finalizar(req.user.id, id(req));
  res.json({ plan: service.obtener(req.user.id, id(req)) });
});
exports.cancelar = manejar((req, res) => {
  service.cancelar(req.user.id, id(req));
  res.json({ ok: true });
});
