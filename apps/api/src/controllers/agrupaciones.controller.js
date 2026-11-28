// Capa "controller": traduce entre HTTP y el service.
const agrupacionesService = require('../services/agrupaciones.service');

function crear(req, res, next) {
  try {
    const agrupacion = agrupacionesService.crear(req.body, req.user.id);
    res.status(201).json({ agrupacion });
  } catch (error) {
    next(error);
  }
}

function listar(req, res, next) {
  try {
    res.json({ agrupaciones: agrupacionesService.listar() });
  } catch (error) {
    next(error);
  }
}

module.exports = { crear, listar };
