// Capa "controller": traduce entre HTTP y el service de plantillas.
const service = require('../services/plantillas.service');

const manejar = (fn) => (req, res, next) => {
  try { fn(req, res); } catch (e) { next(e); }
};
const idDe = (req) => Number(req.params.id);

exports.listar = manejar((req, res) => res.json({ plantillas: service.listar(req.user.id) }));
exports.crear = manejar((req, res) => res.status(201).json({ id: service.crear(req.user.id, req.body?.nombre) }));
exports.obtener = manejar((req, res) => res.json({ plantilla: service.obtener(req.user.id, idDe(req)) }));
exports.guardar = manejar((req, res) => {
  service.guardar(req.user.id, idDe(req), req.body || {});
  res.json({ plantilla: service.obtener(req.user.id, idDe(req)) });
});
exports.eliminar = manejar((req, res) => {
  service.eliminar(req.user.id, idDe(req));
  res.json({ ok: true });
});
