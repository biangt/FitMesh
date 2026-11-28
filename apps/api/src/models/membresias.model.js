// Capa "model": consultas SQL sobre las membresías (a qué agrupación pertenece cada usuario).
const db = require('../config/db');

function aObjeto(fila) {
  return {
    id: fila.id,
    agrupacionId: fila.agrupacion_id,
    agrupacionNombre: fila.agrupacion_nombre,
    esDueno: fila.es_dueno === 1,
    estado: fila.estado,
  };
}

// Devuelve la membresía vigente (pendiente o activa) del usuario, o undefined si no tiene.
function buscarVigentePorUsuario(usuarioId) {
  const fila = db
    .prepare(
      `SELECT m.id, m.agrupacion_id, m.es_dueno, m.estado, a.nombre AS agrupacion_nombre
       FROM membresias m JOIN agrupaciones a ON a.id = m.agrupacion_id
       WHERE m.usuario_id = ? AND m.estado IN ('pendiente', 'activa')`
    )
    .get(usuarioId);
  return fila ? aObjeto(fila) : undefined;
}

function crearPendiente(usuarioId, agrupacionId) {
  return db
    .prepare(`INSERT INTO membresias (usuario_id, agrupacion_id, estado) VALUES (?, ?, 'pendiente')`)
    .run(usuarioId, agrupacionId).lastInsertRowid;
}

// Cancela la solicitud pendiente del usuario. Devuelve true si había una.
function cancelarPendiente(usuarioId) {
  return (
    db
      .prepare(
        `UPDATE membresias SET estado = 'cancelada', resuelta_en = datetime('now')
         WHERE usuario_id = ? AND estado = 'pendiente'`
      )
      .run(usuarioId).changes === 1
  );
}

function listarPendientes(agrupacionId) {
  return db
    .prepare(
      `SELECT m.id, m.solicitada_en, u.nombre, u.email, u.rol
       FROM membresias m JOIN usuarios u ON u.id = m.usuario_id
       WHERE m.agrupacion_id = ? AND m.estado = 'pendiente'
       ORDER BY m.solicitada_en, m.id`
    )
    .all(agrupacionId);
}

function buscarPorId(id) {
  return db
    .prepare(
      `SELECT m.*, u.rol AS usuario_rol FROM membresias m JOIN usuarios u ON u.id = m.usuario_id WHERE m.id = ?`
    )
    .get(id);
}

function contarAlumnosActivos(agrupacionId) {
  return db
    .prepare(
      `SELECT COUNT(*) AS n FROM membresias m JOIN usuarios u ON u.id = m.usuario_id
       WHERE m.agrupacion_id = ? AND m.estado = 'activa' AND u.rol = 'atleta'`
    )
    .get(agrupacionId).n;
}

// Plan + cupos extra vigentes
function limiteDeAlumnos(agrupacionId) {
  return db
    .prepare(
      `SELECT p.max_alumnos + (
         SELECT COALESCE(SUM(c.cantidad), 0) FROM cupos_extra c
         WHERE c.agrupacion_id = a.id AND date('now') BETWEEN c.vigente_desde AND c.vigente_hasta
       ) AS limite
       FROM agrupaciones a JOIN planes_suscripcion p ON p.id = a.plan_id WHERE a.id = ?`
    )
    .get(agrupacionId).limite;
}

// Rechazar: un solo UPDATE
function rechazar(id, resueltaPor) {
  return (
    db
      .prepare(
        `UPDATE membresias SET estado = 'rechazada', resuelta_en = datetime('now'), resuelta_por = ?
         WHERE id = ? AND estado = 'pendiente'`
      )
      .run(resueltaPor, id).changes === 1
  );
}

// Aprobar: activa la membresía y, si es alumno, crea su ficha (con o sin entrenador). Todo junto o nada.
function aprobar(id, resueltaPor, { usuarioId, esAlumno, entrenadorId }) {
  return db.transaction(() => {
    const cambio = db
      .prepare(
        `UPDATE membresias SET estado = 'activa', resuelta_en = datetime('now'), resuelta_por = ?
         WHERE id = ? AND estado = 'pendiente'`
      )
      .run(resueltaPor, id);
    if (cambio.changes !== 1) return false;
    if (esAlumno) {
      db.prepare('INSERT OR IGNORE INTO alumnos (usuario_id, entrenador_id) VALUES (?, ?)').run(usuarioId, entrenadorId);
      if (entrenadorId) {
        db.prepare('INSERT INTO historial_entrenador (alumno_id, entrenador_id) VALUES (?, ?)').run(usuarioId, entrenadorId);
      }
    }
    return true;
  })();
}

module.exports = {
  buscarVigentePorUsuario, crearPendiente, cancelarPendiente, listarPendientes,
  buscarPorId, contarAlumnosActivos, limiteDeAlumnos, rechazar, aprobar,
};
