/** @fileoverview Capa "model": consultas SQL sobre las membresías (a qué agrupación pertenece cada usuario). */

const db = require('../config/db');
const { estadoEfectivo, finDeGracia } = require('../utils/estadoAgrupacion');

/**
 * Traduce una fila de la base al objeto que usa la aplicación.
 * @param {object} fila
 * @returns {object}
 */
function aObjeto(fila) {
  const agrupacion = fila.agrupacion_estado === undefined ? null : {
    estado: fila.agrupacion_estado, vence_el: fila.vence_el, dias_gracia: fila.dias_gracia,
  };
  const estadoAgrupacion = agrupacion ? estadoEfectivo(agrupacion) : undefined;
  return {
    // Estado de la agrupación hoy: el front lo usa para mostrar "suspendida" o el aviso de gracia
    ...(agrupacion && {
      agrupacionEstado: estadoAgrupacion,
      graciaHasta: estadoAgrupacion === 'en_gracia' ? finDeGracia(agrupacion) : null,
    }),
    id: fila.id,
    // Solo para alumnos: el profe asignado (null si todavía no tiene)
    entrenadorNombre: fila.entrenador_nombre ?? null,
    agrupacionId: fila.agrupacion_id,
    agrupacionNombre: fila.agrupacion_nombre,
    esDueno: fila.es_dueno === 1,
    estado: fila.estado,
  };
}

/**
 * Devuelve la membresía vigente (pendiente o activa) del usuario, o undefined si no tiene.
 * @param {number} usuarioId
 * @returns {Promise<object|undefined>}
 */
async function buscarVigentePorUsuario(usuarioId) {
  const fila = await db
    .prepare(
      `SELECT m.id, m.agrupacion_id, m.es_dueno, m.estado, a.nombre AS agrupacion_nombre,
              a.estado AS agrupacion_estado, a.vence_el, a.dias_gracia, en.nombre AS entrenador_nombre
       FROM membresias m JOIN agrupaciones a ON a.id = m.agrupacion_id
       LEFT JOIN alumnos al ON al.usuario_id = m.usuario_id
       LEFT JOIN usuarios en ON en.id = al.entrenador_id
       WHERE m.usuario_id = ? AND m.estado IN ('pendiente', 'activa')`
    )
    .get(usuarioId);
  return fila ? aObjeto(fila) : undefined;
}

/**
 * Crea una solicitud de ingreso.
 * @param {number} usuarioId
 * @param {number} agrupacionId
 * @returns {Promise<number>} Id de la membresía.
 */
async function crearPendiente(usuarioId, agrupacionId) {
  const r = await db
    .prepare(`INSERT INTO membresias (usuario_id, agrupacion_id, estado) VALUES (?, ?, 'pendiente')`)
    .run(usuarioId, agrupacionId);
  return r.lastInsertRowid;
}

/**
 * Cancela la solicitud pendiente del usuario. Devuelve true si había una.
 * @param {number} usuarioId
 * @returns {Promise<boolean>}
 */
async function cancelarPendiente(usuarioId) {
  const r = await db
      .prepare(
        `UPDATE membresias SET estado = 'cancelada', resuelta_en = ahora()
         WHERE usuario_id = ? AND estado = 'pendiente'`
      )
      .run(usuarioId);
  return r.changes === 1;
}

/**
 * Una persona que ya tiene cuenta usa su código de dueño: se gasta el código y queda como dueña.
 * Si tenía una solicitud pendiente, se cancela. Todo junto o nada; devuelve false si el código ya se usó.
 * @param {number} usuarioId
 * @param {number} agrupacionId
 * @returns {Promise<boolean>}
 */
async function reclamarComoDueno(usuarioId, agrupacionId) {
  return db.transaction(async () => {
    const gastado = await db
      .prepare('UPDATE agrupaciones SET codigo_dueno = NULL WHERE id = ? AND codigo_dueno IS NOT NULL')
      .run(agrupacionId);
    if (gastado.changes !== 1) return false;
    await db
      .prepare(`UPDATE membresias SET estado = 'cancelada', resuelta_en = ahora() WHERE usuario_id = ? AND estado = 'pendiente'`)
      .run(usuarioId);
    await db
      .prepare(`INSERT INTO membresias (usuario_id, agrupacion_id, es_dueno, estado, resuelta_en) VALUES (?, ?, 1, 'activa', ahora())`)
      .run(usuarioId, agrupacionId);
    return true;
  })();
}

/**
 * Solicitudes pendientes, de la más antigua a la más nueva.
 * @param {number} agrupacionId
 * @returns {Promise<object[]>}
 */
async function listarPendientes(agrupacionId) {
  return db
    .prepare(
      `SELECT m.id, m.solicitada_en, u.nombre, u.email, u.rol
       FROM membresias m JOIN usuarios u ON u.id = m.usuario_id
       WHERE m.agrupacion_id = ? AND m.estado = 'pendiente'
       ORDER BY m.solicitada_en, m.id`
    )
    .all(agrupacionId);
}

/**
 * Membresía por id, con el rol del usuario.
 * @param {number} id
 * @returns {Promise<object|undefined>}
 */
async function buscarPorId(id) {
  return db
    .prepare(
      `SELECT m.*, u.rol AS usuario_rol FROM membresias m JOIN usuarios u ON u.id = m.usuario_id WHERE m.id = ?`
    )
    .get(id);
}

/**
 * Alumnos activos y no archivados (los que ocupan cupo).
 * @param {number} agrupacionId
 * @returns {Promise<number>}
 */
async function contarAlumnosActivos(agrupacionId) {
  const fila = await db
    .prepare(
      `SELECT COUNT(*) AS n FROM membresias m JOIN usuarios u ON u.id = m.usuario_id
       LEFT JOIN alumnos al ON al.usuario_id = u.id
       WHERE m.agrupacion_id = ? AND m.estado = 'activa' AND u.rol = 'atleta' AND al.archivado_en IS NULL`
    )
    .get(agrupacionId);
  return fila.n;
}

/**
 * Profesores con membresía activa (incluye a la persona dueña, que también es profesor)
 * @param {number} agrupacionId
 * @returns {Promise<number>}
 */
async function contarProfesoresActivos(agrupacionId) {
  const fila = await db
    .prepare(
      `SELECT COUNT(*) AS n FROM membresias m JOIN usuarios u ON u.id = m.usuario_id
       WHERE m.agrupacion_id = ? AND m.estado = 'activa' AND u.rol = 'entrenador'`
    )
    .get(agrupacionId);
  return fila.n;
}

/**
 * Profesores de la agrupación (incluida la persona dueña) con cuántos alumnos activos tiene asignados cada uno.
 * Solo nombre y cantidad: no se comparte el email ni nada de los alumnos. Los archivados no cuentan.
 * @param {number} agrupacionId
 * @returns {Promise<object[]>}
 */
async function listarProfesores(agrupacionId) {
  return db
    .prepare(
      `SELECT u.id, u.nombre, m.es_dueno,
              (SELECT COUNT(*) FROM alumnos a
                 JOIN membresias ma ON ma.usuario_id = a.usuario_id AND ma.estado = 'activa' AND ma.agrupacion_id = m.agrupacion_id
               WHERE a.entrenador_id = u.id AND a.archivado_en IS NULL) AS alumnos
       FROM membresias m JOIN usuarios u ON u.id = m.usuario_id
       WHERE m.agrupacion_id = ? AND m.estado = 'activa' AND u.rol = 'entrenador'
       ORDER BY m.es_dueno DESC, u.nombre`
    )
    .all(agrupacionId);
}

/**
 * Plan + cupos extra vigentes
 * @param {number} agrupacionId
 * @returns {Promise<number>} Máximo de alumnos permitido hoy.
 */
async function limiteDeAlumnos(agrupacionId) {
  const fila = await db
    .prepare(
      `SELECT p.max_alumnos + (
         SELECT COALESCE(SUM(c.cantidad), 0) FROM cupos_extra c
         WHERE c.agrupacion_id = a.id AND hoy() BETWEEN c.vigente_desde AND c.vigente_hasta
       ) AS limite
       FROM agrupaciones a JOIN planes_suscripcion p ON p.id = a.plan_id WHERE a.id = ?`
    )
    .get(agrupacionId);
  return fila.limite;
}

/**
 * Rechazar: un solo UPDATE
 * @param {number} id - Membresía.
 * @param {number} resueltaPor
 * @returns {Promise<boolean>}
 */
async function rechazar(id, resueltaPor) {
  const r = await db
      .prepare(
        `UPDATE membresias SET estado = 'rechazada', resuelta_en = ahora(), resuelta_por = ?
         WHERE id = ? AND estado = 'pendiente'`
      )
      .run(resueltaPor, id);
  return r.changes === 1;
}

/**
 * Aprobar: activa la membresía y, si es alumno, crea su ficha (con o sin entrenador). Todo junto o nada.
 * @param {number} id - Membresía.
 * @param {number} resueltaPor
 * @param {{usuarioId: number, esAlumno: boolean, entrenadorId: ?number}} datos
 * @returns {Promise<boolean>} false si ya estaba resuelta.
 */
async function aprobar(id, resueltaPor, { usuarioId, esAlumno, entrenadorId }) {
  return db.transaction(async () => {
    const cambio = await db
      .prepare(
        `UPDATE membresias SET estado = 'activa', resuelta_en = ahora(), resuelta_por = ?
         WHERE id = ? AND estado = 'pendiente'`
      )
      .run(resueltaPor, id);
    if (cambio.changes !== 1) return false;
    if (esAlumno) {
      await db.prepare('INSERT OR IGNORE INTO alumnos (usuario_id, entrenador_id) VALUES (?, ?)').run(usuarioId, entrenadorId);
      if (entrenadorId) {
        await db.prepare('INSERT INTO historial_entrenador (alumno_id, entrenador_id) VALUES (?, ?)').run(usuarioId, entrenadorId);
      }
    }
    return true;
  })();
}

/**
 * Salir de la agrupación por decisión propia (nunca la persona dueña). Todo junto o nada.
 * La membresía queda como historial con estado 'baja' y se limpia lo que quedaría colgado:
 *  - alumno: sin profe, desarchivado y con sus planes vivos cancelados (así nada de esta agrupación le aparece si entra a otra);
 *  - profesor: sus alumnos vuelven a "Sin asignar".
 * Devuelve null si la membresía ya no estaba activa, o la lista de alumnos que quedaron sin profe (para avisarles).
 * @param {number} usuarioId
 * @param {number} agrupacionId
 * @param {'atleta'|'entrenador'} rol
 * @returns {Promise<?number[]>}
 */
async function darDeBaja(usuarioId, agrupacionId, rol) {
  return db.transaction(async () => {
    const baja = await db
      .prepare(
        `UPDATE membresias SET estado = 'baja', resuelta_en = ahora()
         WHERE usuario_id = ? AND agrupacion_id = ? AND estado = 'activa' AND es_dueno = 0`
      )
      .run(usuarioId, agrupacionId);
    if (baja.changes !== 1) return null;

    const avisar = [];
    if (rol === 'atleta') {
      await db.prepare('UPDATE historial_entrenador SET hasta = ahora() WHERE alumno_id = ? AND hasta IS NULL').run(usuarioId);
      await db.prepare('UPDATE alumnos SET entrenador_id = NULL, archivado_en = NULL, archivado_por = NULL WHERE usuario_id = ?').run(usuarioId);
      await db
        .prepare(`UPDATE planes SET estado = 'cancelado' WHERE alumno_id = ? AND es_plantilla = 0 AND estado IN ('borrador', 'activo')`)
        .run(usuarioId);
    } else {
      const suyos = await db.prepare('SELECT usuario_id, archivado_en FROM alumnos WHERE entrenador_id = ?').all(usuarioId);
      for (const a of suyos) {
        await db.prepare('UPDATE historial_entrenador SET hasta = ahora() WHERE alumno_id = ? AND hasta IS NULL').run(a.usuario_id);
        await db.prepare('UPDATE alumnos SET entrenador_id = NULL WHERE usuario_id = ?').run(a.usuario_id);
        await db.prepare('INSERT INTO historial_entrenador (alumno_id, entrenador_id) VALUES (?, NULL)').run(a.usuario_id);
        if (!a.archivado_en) avisar.push(a.usuario_id); // a los archivados no hace falta mandarles mail
      }
    }
    return avisar;
  })();
}

module.exports = {
  buscarVigentePorUsuario, darDeBaja, listarProfesores, crearPendiente, cancelarPendiente, reclamarComoDueno, listarPendientes,
  buscarPorId, contarAlumnosActivos, contarProfesoresActivos, limiteDeAlumnos, rechazar, aprobar,
};
