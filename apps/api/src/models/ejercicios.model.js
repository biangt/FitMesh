// Capa "model": consultas SQL sobre la biblioteca de ejercicios de cada agrupación.
const db = require('../config/db');
const { BASE } = require('../utils/ejerciciosBase');

function contar(agrupacionId) {
  return db.prepare('SELECT COUNT(*) AS n FROM ejercicios WHERE agrupacion_id = ?').get(agrupacionId).n;
}

// Carga la biblioteca inicial (una sola vez, en una transacción)
function cargarBase(agrupacionId) {
  const insertar = db.prepare(
    'INSERT INTO ejercicios (agrupacion_id, categoria, nombre, descripcion) VALUES (?, ?, ?, ?)'
  );
  db.transaction(() => {
    for (const [categoria, nombre, descripcion] of BASE) insertar.run(agrupacionId, categoria, nombre, descripcion);
  })();
}

function listarActivos(agrupacionId) {
  return db
    .prepare(
      `SELECT id, nombre, categoria, descripcion FROM ejercicios
       WHERE agrupacion_id = ? AND activo = 1 ORDER BY categoria, nombre`
    )
    .all(agrupacionId);
}

function existeNombre(agrupacionId, nombre) {
  return !!db
    .prepare('SELECT 1 FROM ejercicios WHERE agrupacion_id = ? AND lower(nombre) = lower(?)')
    .get(agrupacionId, nombre);
}

function crear(agrupacionId, { nombre, categoria, descripcion }) {
  const id = db
    .prepare('INSERT INTO ejercicios (agrupacion_id, categoria, nombre, descripcion) VALUES (?, ?, ?, ?)')
    .run(agrupacionId, categoria, nombre, descripcion).lastInsertRowid;
  return { id, nombre, categoria, descripcion };
}

// Archivar = ocultarlo de la biblioteca sin romper los planes que ya lo usan
function archivar(id, agrupacionId) {
  return (
    db.prepare('UPDATE ejercicios SET activo = 0 WHERE id = ? AND agrupacion_id = ? AND activo = 1').run(id, agrupacionId)
      .changes === 1
  );
}

module.exports = { contar, cargarBase, listarActivos, existeNombre, crear, archivar };
