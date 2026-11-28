// Capa "controller": traduce entre HTTP y el service de membresías.
const service = require('../services/membresias.service');
const usuarios = require('../models/usuarios.model');

const manejar = (fn) => (req, res, next) => {
  try { fn(req, res); } catch (e) { next(e); }
};

exports.solicitar = manejar((req, res) => {
  service.solicitar(req.user, req.body.codigo);
  res.status(201).json({ usuario: usuarios.buscarPorId(req.user.id) });
});
exports.cancelar = manejar((req, res) => {
  service.cancelar(req.user.id);
  res.json({ usuario: usuarios.buscarPorId(req.user.id) });
});
exports.pendientes = manejar((req, res) => {
  res.json({ solicitudes: service.listarPendientes(req.user.id) });
});
exports.aprobar = manejar((req, res) => {
  service.resolver(req.user.id, Number(req.params.id), 'aprobar', { asignarmela: !!req.body?.asignarmela });
  res.json({ ok: true });
});
exports.rechazar = manejar((req, res) => {
  service.resolver(req.user.id, Number(req.params.id), 'rechazar');
  res.json({ ok: true });
});
