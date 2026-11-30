// Capa "model": consultas SQL sobre los planes de suscripción.
const db = require('../config/db');

function buscarPorId(id) {
  return db
    .prepare('SELECT id, nombre, max_alumnos, precio, precio_cupo_extra, activo FROM planes_suscripcion WHERE id = ?')
    .get(id);
}

function listarActivos() {
  return db.prepare('SELECT id, nombre, max_alumnos, precio, precio_cupo_extra FROM planes_suscripcion WHERE activo = 1 ORDER BY max_alumnos').all();
}

module.exports = { buscarPorId, listarActivos };
