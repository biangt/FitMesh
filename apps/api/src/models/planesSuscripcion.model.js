// Capa "model": consultas SQL sobre los planes de suscripción.
const db = require('../config/db');

function buscarPorId(id) {
  return db
    .prepare('SELECT id, nombre, max_alumnos, precio, activo FROM planes_suscripcion WHERE id = ?')
    .get(id);
}

module.exports = { buscarPorId };
