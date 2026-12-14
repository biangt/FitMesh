// Capa "controller": traduce entre HTTP y el service de membresías.
const service = require('../services/membresias.service');
const usuarios = require('../models/usuarios.model');

const manejar = (fn) => async (req, res, next) => { try { await fn(req, res); } catch (e) { next(e); } };

exports.solicitar = manejar(async (req, res) => {
  await service.solicitar(req.user, req.body.codigo);
  res.status(201).json({ usuario: await usuarios.buscarPorId(req.user.id) });
});
exports.reclamarDueno = manejar(async (req, res) => {
  await service.reclamarDueno(req.user.id, req.body?.codigo);
  res.status(201).json({ usuario: await usuarios.buscarPorId(req.user.id) });
});
exports.salir = manejar(async (req, res) => {
  await service.salir(req.user);
  res.json({ usuario: await usuarios.buscarPorId(req.user.id) });
});
exports.cancelar = manejar(async (req, res) => {
  await service.cancelar(req.user.id);
  res.json({ usuario: await usuarios.buscarPorId(req.user.id) });
});
exports.pendientes = manejar(async (req, res) => {
  res.json({ solicitudes: await service.listarPendientes(req.user.id) });
});
exports.profesores = manejar(async (req, res) => {
  res.json({ profesores: await service.listarProfesores(req.user.id) });
});
exports.miAgrupacion = manejar(async (req, res) => {
  res.json({ agrupacion: await service.resumenDeMiAgrupacion(req.user.id) });
});
exports.aprobar = manejar(async (req, res) => {
  await service.resolver(req.user.id, Number(req.params.id), 'aprobar', { asignarmela: !!req.body?.asignarmela });
  res.json({ ok: true });
});
exports.rechazar = manejar(async (req, res) => {
  await service.resolver(req.user.id, Number(req.params.id), 'rechazar');
  res.json({ ok: true });
});
