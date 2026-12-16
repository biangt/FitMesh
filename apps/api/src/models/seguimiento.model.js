/** @fileoverview Capa "model": consultas del lado del alumno (su plan, su seguimiento y sus medidas). */

const db = require('../config/db');

/**
 * Planes ya asignados (activos) del alumno, el más próximo primero
 * @param {number} alumnoId
 * @returns {Promise<object[]>}
 */
async function planesAsignados(alumnoId) {
  return db
    .prepare(`SELECT * FROM planes WHERE alumno_id = ? AND es_plantilla = 0 AND estado = 'activo' ORDER BY fecha_inicio`)
    .all(alumnoId);
}

/**
 * @param {number} alumnoId
 * @returns {Promise<?string>}
 */
async function nombreProfesor(alumnoId) {
  const f = await db
    .prepare('SELECT e.nombre FROM alumnos a JOIN usuarios e ON e.id = a.entrenador_id WHERE a.usuario_id = ?')
    .get(alumnoId);
  return f ? f.nombre : null;
}

/**
 * Sesiones ya marcadas de un plan.
 * @param {number} planId
 * @returns {Promise<object[]>}
 */
async function seguimientoDelPlan(planId) {
  return db
    .prepare(
      `SELECT r.sesion_id, r.estado, r.comentario, r.fecha
       FROM sesiones_realizadas r JOIN plan_sesiones s ON s.id = r.sesion_id WHERE s.plan_id = ?`
    )
    .all(planId);
}

/**
 * Cuántas sesiones de entrenamiento (sin días de descanso) tiene el plan y cuántas se hicieron u omitieron
 * @param {number} planId
 * @returns {Promise<{total: number, hechas: number, omitidas: number}>}
 */
async function progresoDePlan(planId) {
  return db
    .prepare(
      `SELECT COUNT(*) AS total,
              COALESCE(SUM(CASE WHEN r.estado = 'hecha' THEN 1 ELSE 0 END), 0) AS hechas,
              COALESCE(SUM(CASE WHEN r.estado = 'omitida' THEN 1 ELSE 0 END), 0) AS omitidas
       FROM plan_sesiones s LEFT JOIN sesiones_realizadas r ON r.sesion_id = s.id
       WHERE s.plan_id = ? AND s.es_descanso = 0`
    )
    .get(planId);
}

/**
 * Una sesión junto con los datos de su plan (para validar que es del alumno y está vigente)
 * @param {number} sesionId
 * @returns {Promise<object|undefined>}
 */
async function buscarSesion(sesionId) {
  return db
    .prepare(
      `SELECT s.id, s.es_descanso, p.alumno_id, p.estado AS plan_estado, p.fecha_inicio, p.fecha_fin
       FROM plan_sesiones s JOIN planes p ON p.id = s.plan_id WHERE s.id = ? AND p.es_plantilla = 0`
    )
    .get(sesionId);
}

/**
 * Guarda la respuesta del alumno; si ya había una, la reemplaza (upsert).
 * @param {number} sesionId
 * @param {'hecha'|'omitida'} estado
 * @param {?string} comentario
 * @param {string} fecha
 */
async function registrarSesion(sesionId, estado, comentario, fecha) {
  await db.prepare(
    `INSERT INTO sesiones_realizadas (sesion_id, estado, comentario, fecha) VALUES (?, ?, ?, ?)
     ON CONFLICT(sesion_id) DO UPDATE SET estado = excluded.estado, comentario = excluded.comentario, fecha = excluded.fecha`
  ).run(sesionId, estado, comentario, fecha);
}

/**
 * Todas las sesiones marcadas por el alumno.
 * @param {number} alumnoId
 * @returns {Promise<object[]>}
 */
async function historial(alumnoId) {
  return db
    .prepare(
      `SELECT r.id, r.fecha, r.estado, r.comentario, s.semana, s.dia, s.titulo, p.nombre AS plan
       FROM sesiones_realizadas r
       JOIN plan_sesiones s ON s.id = r.sesion_id
       JOIN planes p ON p.id = s.plan_id
       WHERE p.alumno_id = ? ORDER BY r.fecha DESC, r.id DESC`
    )
    .all(alumnoId);
}

/**
 * Registros de peso y salud, del más nuevo al más viejo.
 * @param {number} alumnoId
 * @returns {Promise<object[]>}
 */
async function listarMedidas(alumnoId) {
  return db
    .prepare('SELECT id, fecha, peso_kg, comentario_salud FROM registros_medida WHERE alumno_id = ? ORDER BY fecha DESC, id DESC')
    .all(alumnoId);
}

/**
 * Agrega un registro de peso y/o salud.
 * @param {number} alumnoId
 * @param {string} fecha
 * @param {?number} pesoKg
 * @param {?string} comentario
 */
async function crearMedida(alumnoId, fecha, pesoKg, comentario) {
  await db.prepare('INSERT INTO registros_medida (alumno_id, fecha, peso_kg, comentario_salud) VALUES (?, ?, ?, ?)')
    .run(alumnoId, fecha, pesoKg, comentario);
}

/**
 * Datos de perfil del alumno.
 * @param {number} alumnoId
 * @returns {Promise<object|undefined>}
 */
async function perfilDe(alumnoId) {
  return db.prepare('SELECT fecha_nac, altura_cm, alimentacion, patologias FROM alumnos WHERE usuario_id = ?').get(alumnoId);
}

/**
 * Actualiza el perfil del alumno.
 * @param {number} alumnoId
 * @param {{fechaNac: ?string, alturaCm: ?number, alimentacion: ?string, patologias: ?string}} datos
 */
async function guardarPerfil(alumnoId, { fechaNac, alturaCm, alimentacion, patologias }) {
  await db.prepare('UPDATE alumnos SET fecha_nac = ?, altura_cm = ?, alimentacion = ?, patologias = ? WHERE usuario_id = ?')
    .run(fechaNac, alturaCm, alimentacion, patologias, alumnoId);
}

module.exports = { perfilDe, guardarPerfil, planesAsignados, nombreProfesor, seguimientoDelPlan, buscarSesion, registrarSesion, historial, listarMedidas, crearMedida, progresoDePlan };
