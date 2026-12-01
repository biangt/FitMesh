// Capa "controller": traduce entre HTTP y el service de plantillas.
const service = require('../services/plantillas.service');

const manejar = (fn) => async (req, res, next) => { try { await fn(req, res); } catch (e) { next(e); } };
const idDe = (req) => Number(req.params.id);

exports.listar = manejar(async (req, res) => res.json({ plantillas: await service.listar(req.user.id) }));
exports.crear = manejar(async (req, res) => res.status(201).json({ id: await service.crear(req.user.id, req.body?.nombre) }));
exports.obtener = manejar(async (req, res) => res.json({ plantilla: await service.obtener(req.user.id, idDe(req)) }));
exports.guardar = manejar(async (req, res) => {
  await service.guardar(req.user.id, idDe(req), req.body || {});
  res.json({ plantilla: await service.obtener(req.user.id, idDe(req)) });
});
exports.eliminar = manejar(async (req, res) => {
  await service.eliminar(req.user.id, idDe(req));
  res.json({ ok: true });
});
