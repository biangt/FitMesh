/** @fileoverview Capa "model": consultas SQL sobre los planes de suscripción. */

const db = require('../config/db');

/**
 * @param {number} id
 * @returns {Promise<object|undefined>}
 */
async function buscarPorId(id) {
  return db
    .prepare('SELECT id, nombre, max_alumnos, precio, precio_cupo_extra, activo FROM planes_suscripcion WHERE id = ?')
    .get(id);
}

/**
 * Planes que se pueden contratar, del más chico al más grande.
 * @returns {Promise<object[]>}
 */
async function listarActivos() {
  return db.prepare('SELECT id, nombre, max_alumnos, precio, precio_cupo_extra FROM planes_suscripcion WHERE activo = 1 ORDER BY max_alumnos').all();
}

module.exports = { buscarPorId, listarActivos };
