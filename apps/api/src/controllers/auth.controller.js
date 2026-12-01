// Capa "controller": traduce entre HTTP y el service.
// Lee lo que mandó el usuario (req.body), llama al service y arma la respuesta.
const authService = require('../services/auth.service');
const usuarios = require('../models/usuarios.model');

async function registrar(req, res, next) {
  try {
    const usuario = await authService.registrar(req.body);
    res.status(201).json({ usuario });
  } catch (error) {
    next(error); // el errorHandler lo convierte en respuesta
  }
}

async function login(req, res, next) {
  try {
    const resultado = await authService.login(req.body);
    res.json(resultado); // { token, usuario }
  } catch (error) {
    next(error);
  }
}

// "¿Quién soy?": devuelve el usuario dueño del token (sirve para probar que el token anda)
async function yo(req, res, next) {
  try {
    const usuario = await usuarios.buscarPorId(req.user.id);
    res.json({ usuario });
  } catch (error) {
    next(error);
  }
}

async function olvide(req, res, next) {
  try {
    await authService.pedirRecuperacion(req.body || {});
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
}

async function restablecer(req, res, next) {
  try {
    await authService.restablecer(req.body || {});
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
}

module.exports = { registrar, login, yo, olvide, restablecer };
