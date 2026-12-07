// Capa "controller": traduce entre HTTP y el service de alumnos.
const service = require('../services/alumnos.service');

const manejar = (fn) => async (req, res, next) => { try { await fn(req, res); } catch (e) { next(e); } };

exports.listar = manejar(async (req, res) => {
  res.json({ alumnos: await service.listar(req.user.id, req.query.vista) });
});
exports.asignarme = manejar(async (req, res) => {
  await service.asignarme(req.user.id, Number(req.params.id));
  res.json({ ok: true });
});
exports.soltar = manejar(async (req, res) => {
  await service.soltar(req.user.id, Number(req.params.id));
  res.json({ ok: true });
});
exports.archivar = manejar(async (req, res) => {
  await service.archivar(req.user.id, Number(req.params.id));
  res.json({ ok: true });
});
exports.desarchivar = manejar(async (req, res) => {
  await service.desarchivar(req.user.id, Number(req.params.id));
  res.json({ ok: true });
});
exports.cuota = manejar(async (req, res) => {
  await service.marcarCuota(req.user.id, Number(req.params.id), req.body?.estado);
  res.json({ ok: true });
});
exports.ficha = manejar(async (req, res) => res.json(await service.ficha(req.user.id, Number(req.params.id))));
exports.seguimiento = manejar(async (req, res) =>
  res.json({ sesiones: await service.seguimientoGeneral(req.user.id, req.query.soloComentarios === '1') }));
