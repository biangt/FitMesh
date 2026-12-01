// Capa "controller": traduce entre HTTP y el service del alumno.
const service = require('../services/seguimiento.service');

const manejar = (fn) => async (req, res, next) => { try { await fn(req, res); } catch (e) { next(e); } };

exports.miPlan = manejar(async (req, res) => res.json(await service.miPlan(req.user.id)));
exports.registrar = manejar(async (req, res) => {
  await service.registrar(req.user.id, Number(req.params.id), req.body || {});
  res.json({ ok: true });
});
exports.historial = manejar(async (req, res) => res.json({ sesiones: await service.historial(req.user.id) }));
exports.medidas = manejar(async (req, res) => res.json(await service.medidas(req.user.id)));
exports.guardarMedida = manejar(async (req, res) => {
  await service.guardarMedida(req.user.id, req.body || {});
  res.status(201).json(await service.medidas(req.user.id));
});
exports.perfil = manejar(async (req, res) => res.json({ perfil: await service.perfil(req.user.id) }));
exports.guardarPerfil = manejar(async (req, res) => {
  await service.guardarPerfil(req.user.id, req.body || {});
  res.json({ perfil: await service.perfil(req.user.id) });
});
