// Capa "model": consultas SQL sobre las membresías (a qué agrupación pertenece cada usuario).
const db = require('../config/db');
const { estadoEfectivo, finDeGracia } = require('../utils/estadoAgrupacion');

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
    agrupacionId: fila.agrupacion_id,
    agrupacionNombre: fila.agrupacion_nombre,
    esDueno: fila.es_dueno === 1,
    estado: fila.estado,
  };
}

// Devuelve la membresía vigente (pendiente o activa) del usuario, o undefined si no tiene.
async function buscarVigentePorUsuario(usuarioId) {
  const fila = await db
    .prepare(
      `SELECT m.id, m.agrupacion_id, m.es_dueno, m.estado, a.nombre AS agrupacion_nombre,
              a.estado AS agrupacion_estado, a.vence_el, a.dias_gracia
       FROM membresias m JOIN agrupaciones a ON a.id = m.agrupacion_id
       WHERE m.usuario_id = ? AND m.estado IN ('pendiente', 'activa')`
    )
    .get(usuarioId);
  return fila ? aObjeto(fila) : undefined;
}

async function crearPendiente(usuarioId, agrupacionId) {
  const r = await db
    .prepare(`INSERT INTO membresias (usuario_id, agrupacion_id, estado) VALUES (?, ?, 'pendiente')`)
    .run(usuarioId, agrupacionId);
  return r.lastInsertRowid;
}

// Cancela la solicitud pendiente del usuario. Devuelve true si había una.
async function cancelarPendiente(usuarioId) {
  const r = await db
      .prepare(
        `UPDATE membresias SET estado = 'cancelada', resuelta_en = ahora()
         WHERE usuario_id = ? AND estado = 'pendiente'`
      )
      .run(usuarioId);
  return r.changes === 1;
}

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

async function buscarPorId(id) {
  return db
    .prepare(
      `SELECT m.*, u.rol AS usuario_rol FROM membresias m JOIN usuarios u ON u.id = m.usuario_id WHERE m.id = ?`
    )
    .get(id);
}

async function contarAlumnosActivos(agrupacionId) {
  const fila = await db
    .prepare(
      `SELECT COUNT(*) AS n FROM membresias m JOIN usuarios u ON u.id = m.usuario_id
       WHERE m.agrupacion_id = ? AND m.estado = 'activa' AND u.rol = 'atleta'`
    )
    .get(agrupacionId);
  return fila.n;
}

// Plan + cupos extra vigentes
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

// Rechazar: un solo UPDATE
async function rechazar(id, resueltaPor) {
  const r = await db
      .prepare(
        `UPDATE membresias SET estado = 'rechazada', resuelta_en = ahora(), resuelta_por = ?
         WHERE id = ? AND estado = 'pendiente'`
      )
      .run(resueltaPor, id);
  return r.changes === 1;
}

// Aprobar: activa la membresía y, si es alumno, crea su ficha (con o sin entrenador). Todo junto o nada.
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

module.exports = {
  buscarVigentePorUsuario, crearPendiente, cancelarPendiente, listarPendientes,
  buscarPorId, contarAlumnosActivos, limiteDeAlumnos, rechazar, aprobar,
};
