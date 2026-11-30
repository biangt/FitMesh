// Capa "controller": traduce entre HTTP y el service de alumnos.
const service = require('../services/alumnos.service');

const manejar = (fn) => (req, res, next) => {
  try { fn(req, res); } catch (e) { next(e); }
};

exports.listar = manejar((req, res) => {
  res.json({ alumnos: service.listar(req.user.id, req.query.vista) });
});
exports.asignarme = manejar((req, res) => {
  service.asignarme(req.user.id, Number(req.params.id));
  res.json({ ok: true });
});
exports.soltar = manejar((req, res) => {
  service.soltar(req.user.id, Number(req.params.id));
  res.json({ ok: true });
});
exports.cuota = manejar((req, res) => {
  service.marcarCuota(req.user.id, Number(req.params.id), req.body?.estado);
  res.json({ ok: true });
});
exports.ficha = manejar((req, res) => res.json(service.ficha(req.user.id, Number(req.params.id))));
exports.seguimiento = manejar((req, res) =>
  res.json({ sesiones: service.seguimientoGeneral(req.user.id, req.query.soloComentarios === '1') }));
