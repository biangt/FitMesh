// Capa "controller": traduce entre HTTP y el service de planes de alumno.
const service = require('../services/planes.service');

const manejar = (fn) => async (req, res, next) => { try { await fn(req, res); } catch (e) { next(e); } };
const id = (req) => Number(req.params.id);

exports.delAlumno = manejar(async (req, res) => res.json(await service.delAlumno(req.user.id, Number(req.params.alumnoId))));
exports.crear = manejar(async (req, res) =>
  res.status(201).json({ plan: await service.crearParaAlumno(req.user.id, Number(req.params.alumnoId), req.body?.plantillaId) }));
exports.obtener = manejar(async (req, res) => res.json({ plan: await service.obtener(req.user.id, id(req)) }));
exports.guardar = manejar(async (req, res) => {
  await service.guardar(req.user.id, id(req), req.body || {});
  res.json({ plan: await service.obtener(req.user.id, id(req)) });
});
exports.activar = manejar(async (req, res) => {
  await service.activar(req.user.id, id(req), req.body?.fechaInicio);
  res.json({ plan: await service.obtener(req.user.id, id(req)) });
});
exports.finalizar = manejar(async (req, res) => {
  await service.finalizar(req.user.id, id(req));
  res.json({ plan: await service.obtener(req.user.id, id(req)) });
});
exports.cancelar = manejar(async (req, res) => {
  await service.cancelar(req.user.id, id(req));
  res.json({ ok: true });
});
