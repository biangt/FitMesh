/**
 * @fileoverview Capa "controller": traduce entre HTTP y el service.
 * Lee lo que mandó el usuario (req.body), llama al service y arma la respuesta.
 */

const authService = require('../services/auth.service');
const usuarios = require('../models/usuarios.model');

/**
 * POST /api/auth/register: crea una cuenta (201).
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next - Pasa el error al errorHandler.
 */
async function registrar(req, res, next) {
  try {
    const usuario = await authService.registrar(req.body);
    res.status(201).json({ usuario });
  } catch (error) {
    next(error); // el errorHandler lo convierte en respuesta
  }
}

/**
 * POST /api/auth/login: devuelve { token, usuario }.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next - Pasa el error al errorHandler.
 */
async function login(req, res, next) {
  try {
    const resultado = await authService.login(req.body);
    res.json(resultado); // { token, usuario }
  } catch (error) {
    next(error);
  }
}

/**
 * "¿Quién soy?": devuelve el usuario dueño del token (sirve para probar que el token anda)
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next - Pasa el error al errorHandler.
 */
async function yo(req, res, next) {
  try {
    const usuario = await usuarios.buscarPorId(req.user.id);
    res.json({ usuario });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/olvide: pide el link de recuperación.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next - Pasa el error al errorHandler.
 */
async function olvide(req, res, next) {
  try {
    await authService.pedirRecuperacion(req.body || {});
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
}

/**
 * POST /api/auth/restablecer: cambia la contraseña usando el link.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next - Pasa el error al errorHandler.
 */
async function restablecer(req, res, next) {
  try {
    await authService.restablecer(req.body || {});
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
}

module.exports = { registrar, login, yo, olvide, restablecer };
