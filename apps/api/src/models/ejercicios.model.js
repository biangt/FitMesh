/** @fileoverview Capa "model": consultas SQL sobre la biblioteca de ejercicios de cada agrupación. */

const db = require('../config/db');
const { BASE } = require('../utils/ejerciciosBase');

/**
 * Cantidad de ejercicios de la agrupación (incluye archivados).
 * @param {number} agrupacionId
 * @returns {Promise<number>}
 */
async function contar(agrupacionId) {
  const fila = await db.prepare('SELECT COUNT(*) AS n FROM ejercicios WHERE agrupacion_id = ?').get(agrupacionId);
  return fila.n;
}

/**
 * Carga la biblioteca inicial (una sola vez, en una transacción)
 * @param {number} agrupacionId
 */
async function cargarBase(agrupacionId) {
  const insertar = db.prepare(
    'INSERT INTO ejercicios (agrupacion_id, categoria, nombre, descripcion) VALUES (?, ?, ?, ?)'
  );
  await db.transaction(async () => {
    for (const [categoria, nombre, descripcion] of BASE) await insertar.run(agrupacionId, categoria, nombre, descripcion);
  })();
}

/**
 * Ejercicios no archivados, ordenados por categoría y nombre.
 * @param {number} agrupacionId
 * @returns {Promise<object[]>}
 */
async function listarActivos(agrupacionId) {
  return db
    .prepare(
      `SELECT id, nombre, categoria, descripcion FROM ejercicios
       WHERE agrupacion_id = ? AND activo = 1 ORDER BY categoria, nombre`
    )
    .all(agrupacionId);
}

/**
 * @param {number} agrupacionId
 * @param {string} nombre
 * @returns {Promise<boolean>}
 */
async function existeNombre(agrupacionId, nombre) {
  return !!(await db
    .prepare('SELECT 1 FROM ejercicios WHERE agrupacion_id = ? AND lower(nombre) = lower(?)')
    .get(agrupacionId, nombre));
}

/**
 * @param {number} agrupacionId
 * @param {{nombre: string, categoria: string, descripcion: ?string}} datos
 * @returns {Promise<object>} El ejercicio creado.
 */
async function crear(agrupacionId, { nombre, categoria, descripcion }) {
  const r = await db
    .prepare('INSERT INTO ejercicios (agrupacion_id, categoria, nombre, descripcion) VALUES (?, ?, ?, ?)')
    .run(agrupacionId, categoria, nombre, descripcion);
  const id = r.lastInsertRowid;
  return { id, nombre, categoria, descripcion };
}

/**
 * Archivar = ocultarlo de la biblioteca sin romper los planes que ya lo usan
 * @param {number} id
 * @param {number} agrupacionId
 * @returns {Promise<boolean>}
 */
async function archivar(id, agrupacionId) {
  const r = await db.prepare('UPDATE ejercicios SET activo = 0 WHERE id = ? AND agrupacion_id = ? AND activo = 1').run(id, agrupacionId);
  return r.changes === 1;
}

module.exports = { contar, cargarBase, listarActivos, existeNombre, crear, archivar };
