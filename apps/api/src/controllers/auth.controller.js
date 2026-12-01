// Capa "controller": traduce entre HTTP y el service.
// Lee lo que mandó el usuario (req.body), llama al service y arma la respuesta.
const authService = require('../services/auth.service');
const usuarios = require('../models/usuarios.model');

function registrar(req, res, next) {
  try {
    const usuario = authService.registrar(req.body);
    res.status(201).json({ usuario });
  } catch (error) {
    next(error); // el errorHandler lo convierte en respuesta
  }
}

function login(req, res, next) {
  try {
    const resultado = authService.login(req.body);
    res.json(resultado); // { token, usuario }
  } catch (error) {
    next(error);
  }
}

// "¿Quién soy?": devuelve el usuario dueño del token (sirve para probar que el token anda)
function yo(req, res, next) {
  try {
    const usuario = usuarios.buscarPorId(req.user.id);
    res.json({ usuario });
  } catch (error) {
    next(error);
  }
}

function olvide(req, res, next) {
  try {
    authService.pedirRecuperacion(req.body || {});
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
}

function restablecer(req, res, next) {
  try {
    authService.restablecer(req.body || {});
    res.json({ ok: true });
  } catch (error) {
    next(error);
  }
}

module.exports = { registrar, login, yo, olvide, restablecer };
