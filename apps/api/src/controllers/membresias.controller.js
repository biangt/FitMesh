/** @fileoverview Capa "controller": traduce entre HTTP y el service de membresías. */

const service = require('../services/membresias.service');
const usuarios = require('../models/usuarios.model');

/** Envuelve un controller asíncrono para que los errores lleguen al errorHandler. */
const manejar = (fn) => async (req, res, next) => { try { await fn(req, res); } catch (e) { next(e); } };

/**
 * POST /solicitar: pide ingreso con el código de invitación.
 * @type {import('express').RequestHandler}
 */
exports.solicitar = manejar(async (req, res) => {
  await service.solicitar(req.user, req.body.codigo);
  res.status(201).json({ usuario: await usuarios.buscarPorId(req.user.id) });
});
/**
 * POST /dueno: usa un código de dueño desde una cuenta ya creada.
 * @type {import('express').RequestHandler}
 */
exports.reclamarDueno = manejar(async (req, res) => {
  await service.reclamarDueno(req.user.id, req.body?.codigo);
  res.status(201).json({ usuario: await usuarios.buscarPorId(req.user.id) });
});
/**
 * POST /salir: dejar la agrupación.
 * @type {import('express').RequestHandler}
 */
exports.salir = manejar(async (req, res) => {
  await service.salir(req.user);
  res.json({ usuario: await usuarios.buscarPorId(req.user.id) });
});
/**
 * DELETE /mia: cancela la solicitud pendiente.
 * @type {import('express').RequestHandler}
 */
exports.cancelar = manejar(async (req, res) => {
  await service.cancelar(req.user.id);
  res.json({ usuario: await usuarios.buscarPorId(req.user.id) });
});
/**
 * GET /pendientes: solicitudes por resolver.
 * @type {import('express').RequestHandler}
 */
exports.pendientes = manejar(async (req, res) => {
  res.json({ solicitudes: await service.listarPendientes(req.user.id) });
});
/**
 * GET /profesores
 * @type {import('express').RequestHandler}
 */
exports.profesores = manejar(async (req, res) => {
  res.json({ profesores: await service.listarProfesores(req.user.id) });
});
/**
 * GET /mi-agrupacion: código de invitación y conteos.
 * @type {import('express').RequestHandler}
 */
exports.miAgrupacion = manejar(async (req, res) => {
  res.json({ agrupacion: await service.resumenDeMiAgrupacion(req.user.id) });
});
/**
 * POST /:id/aprobar con { asignarmela }.
 * @type {import('express').RequestHandler}
 */
exports.aprobar = manejar(async (req, res) => {
  await service.resolver(req.user.id, Number(req.params.id), 'aprobar', { asignarmela: !!req.body?.asignarmela });
  res.json({ ok: true });
});
/**
 * POST /:id/rechazar
 * @type {import('express').RequestHandler}
 */
exports.rechazar = manejar(async (req, res) => {
  await service.resolver(req.user.id, Number(req.params.id), 'rechazar');
  res.json({ ok: true });
});
