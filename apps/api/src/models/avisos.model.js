/** @fileoverview Capa "model": consultas para los avisos automáticos (los que no dependen de una acción de una persona). */

const db = require('../config/db');

/**
 * Devuelve true si la clave es nueva (hay que enviar) y la deja anotada; false si ese aviso ya salió.
 * @param {string} clave - Identificador único del aviso.
 * @returns {Promise<boolean>}
 */
async function reservar(clave) {
  const r = await db.prepare('INSERT OR IGNORE INTO avisos_enviados (clave) VALUES (?)').run(clave);
  return r.changes === 1;
}

/**
 * Agrupaciones que tienen fecha de vencimiento.
 * @returns {Promise<object[]>}
 */
async function agrupacionesConVencimiento() {
  return db.prepare('SELECT id, nombre, estado, vence_el, dias_gracia FROM agrupaciones WHERE vence_el IS NOT NULL').all();
}

/**
 * Planes activos que terminan entre hoy y la fecha límite
 * @param {string} desde - AAAA-MM-DD.
 * @param {string} hasta - AAAA-MM-DD.
 * @returns {Promise<object[]>}
 */
async function planesPorTerminar(desde, hasta) {
  return db
    .prepare(
      `SELECT p.id, p.nombre, p.fecha_fin, p.alumno_id, a.entrenador_id
       FROM planes p JOIN alumnos a ON a.usuario_id = p.alumno_id
       WHERE p.es_plantilla = 0 AND p.estado = 'activo' AND a.archivado_en IS NULL AND p.fecha_fin BETWEEN ? AND ?`
    )
    .all(desde, hasta);
}

/**
 * Agrupaciones no suspendidas a mano, con alumnos activos y límite (plan + cupos extra vigentes)
 * @returns {Promise<object[]>}
 */
async function ocupacionDeCupos() {
  return db
    .prepare(
      `SELECT a.id, a.nombre, a.estado, a.vence_el, a.dias_gracia,
              p.max_alumnos + (SELECT COALESCE(SUM(c.cantidad), 0) FROM cupos_extra c
                               WHERE c.agrupacion_id = a.id AND hoy() BETWEEN c.vigente_desde AND c.vigente_hasta) AS limite,
              (SELECT COUNT(*) FROM membresias m JOIN usuarios u ON u.id = m.usuario_id
               LEFT JOIN alumnos al ON al.usuario_id = u.id
               WHERE m.agrupacion_id = a.id AND m.estado = 'activa' AND u.rol = 'atleta' AND al.archivado_en IS NULL) AS alumnos
       FROM agrupaciones a JOIN planes_suscripcion p ON p.id = a.plan_id
       WHERE a.estado <> 'suspendida'`
    )
    .all();
}

module.exports = { reservar, agrupacionesConVencimiento, planesPorTerminar, ocupacionDeCupos };
