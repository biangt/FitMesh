/** @fileoverview Capa "model": consultas SQL sobre los alumnos de una agrupación. */

const db = require('../config/db');

/** Columnas y tablas que comparten las consultas de alumnos. */
const COLUMNAS = `u.id, u.nombre, u.email, a.entrenador_id, e.nombre AS entrenador_nombre,
                  a.cuota_estado, a.cuota_vence_el, a.archivado_en`;
const BASE = `FROM alumnos a
  JOIN usuarios u ON u.id = a.usuario_id
  JOIN membresias m ON m.usuario_id = u.id AND m.estado = 'activa'
  LEFT JOIN usuarios e ON e.id = a.entrenador_id`;

/**
 * Alumnos activos (no archivados) de un profe.
 * @param {number} agrupacionId
 * @param {number} entrenadorId
 * @returns {Promise<object[]>}
 */
async function listarDeEntrenador(agrupacionId, entrenadorId) {
  return db.prepare(`SELECT ${COLUMNAS} ${BASE} WHERE m.agrupacion_id = ? AND a.entrenador_id = ? AND a.archivado_en IS NULL ORDER BY u.nombre`)
    .all(agrupacionId, entrenadorId);
}

/**
 * Alumnos de la agrupación que no tienen profe.
 * @param {number} agrupacionId
 * @returns {Promise<object[]>}
 */
async function listarSinAsignar(agrupacionId) {
  return db.prepare(`SELECT ${COLUMNAS} ${BASE} WHERE m.agrupacion_id = ? AND a.entrenador_id IS NULL AND a.archivado_en IS NULL ORDER BY u.nombre`)
    .all(agrupacionId);
}

/**
 * Alumnos archivados de la agrupación (los ven todos los profes, para poder desarchivarlos)
 * @param {number} agrupacionId
 * @returns {Promise<object[]>}
 */
async function listarArchivados(agrupacionId) {
  return db.prepare(`SELECT ${COLUMNAS} ${BASE} WHERE m.agrupacion_id = ? AND a.archivado_en IS NOT NULL ORDER BY a.archivado_en DESC, u.nombre`)
    .all(agrupacionId);
}

/**
 * Archivar / desarchivar: el alumno no se borra ni pierde su historial
 * @param {number} alumnoId
 * @param {number} profeId - Quién lo archiva.
 * @returns {Promise<boolean>} true si cambió algo.
 */
async function archivar(alumnoId, profeId) {
  const r = await db.prepare('UPDATE alumnos SET archivado_en = ahora(), archivado_por = ? WHERE usuario_id = ? AND archivado_en IS NULL')
    .run(profeId, alumnoId);
  return r.changes === 1;
}
/**
 * @param {number} alumnoId
 * @returns {Promise<boolean>} true si cambió algo.
 */
async function desarchivar(alumnoId) {
  const r = await db.prepare('UPDATE alumnos SET archivado_en = NULL, archivado_por = NULL WHERE usuario_id = ? AND archivado_en IS NOT NULL')
    .run(alumnoId);
  return r.changes === 1;
}

/**
 * Un alumno solo cuenta si su membresía activa es de esa agrupación
 * @param {number} alumnoId
 * @param {number} agrupacionId
 * @returns {Promise<object|undefined>}
 */
async function buscar(alumnoId, agrupacionId) {
  return db.prepare(`SELECT ${COLUMNAS} ${BASE} WHERE u.id = ? AND m.agrupacion_id = ?`).get(alumnoId, agrupacionId);
}

/**
 * Cambia de entrenador (o lo deja sin asignar con null) y guarda el historial. Todo junto o nada.
 * @param {number} alumnoId
 * @param {?number} entrenadorId
 */
async function cambiarEntrenador(alumnoId, entrenadorId) {
  await db.transaction(async () => {
    await db.prepare(`UPDATE historial_entrenador SET hasta = ahora() WHERE alumno_id = ? AND hasta IS NULL`).run(alumnoId);
    await db.prepare('UPDATE alumnos SET entrenador_id = ? WHERE usuario_id = ?').run(entrenadorId, alumnoId);
    await db.prepare('INSERT INTO historial_entrenador (alumno_id, entrenador_id) VALUES (?, ?)').run(alumnoId, entrenadorId);
  })();
}

/**
 * Guarda el estado de la cuota.
 * @param {number} alumnoId
 * @param {'al_dia'|'vencida'} estado
 */
async function marcarCuota(alumnoId, estado) {
  await db.prepare('UPDATE alumnos SET cuota_estado = ? WHERE usuario_id = ?').run(estado, alumnoId);
}

/**
 * Datos de la ficha del alumno (los de salud salen aparte, de registros_medida)
 * @param {number} alumnoId
 * @param {number} agrupacionId
 * @returns {Promise<object|undefined>}
 */
async function datosFicha(alumnoId, agrupacionId) {
  return db
    .prepare(
      `SELECT u.id, u.nombre, u.email, a.entrenador_id, a.fecha_nac, a.altura_cm, a.alimentacion, a.patologias, a.cuota_estado, a.cuota_vence_el, m.resuelta_en AS desde
       FROM alumnos a JOIN usuarios u ON u.id = a.usuario_id
       JOIN membresias m ON m.usuario_id = u.id AND m.estado = 'activa'
       WHERE u.id = ? AND m.agrupacion_id = ?`
    )
    .get(alumnoId, agrupacionId);
}

/**
 * Últimas sesiones marcadas por los alumnos de este profesor
 * @param {number} entrenadorId
 * @param {boolean} soloConComentario
 * @returns {Promise<object[]>} Como máximo 60.
 */
async function seguimientoDe(entrenadorId, soloConComentario) {
  return db
    .prepare(
      `SELECT r.id, r.fecha, r.estado, r.comentario, s.semana, s.dia, s.titulo, p.nombre AS plan,
              u.id AS alumno_id, u.nombre AS alumno
       FROM sesiones_realizadas r
       JOIN plan_sesiones s ON s.id = r.sesion_id
       JOIN planes p ON p.id = s.plan_id
       JOIN alumnos a ON a.usuario_id = p.alumno_id
       JOIN usuarios u ON u.id = a.usuario_id
       WHERE a.entrenador_id = ? AND a.archivado_en IS NULL ${soloConComentario ? "AND r.comentario IS NOT NULL" : ''}
       ORDER BY r.fecha DESC, r.id DESC LIMIT 60`
    )
    .all(entrenadorId);
}

module.exports = { datosFicha, seguimientoDe, listarDeEntrenador, listarSinAsignar, listarArchivados, archivar, desarchivar, buscar, cambiarEntrenador, marcarCuota };
