// Capa "model": consultas SQL sobre los alumnos de una agrupación.
const db = require('../config/db');

const COLUMNAS = `u.id, u.nombre, u.email, a.entrenador_id, e.nombre AS entrenador_nombre,
                  a.cuota_estado, a.cuota_vence_el`;
const BASE = `FROM alumnos a
  JOIN usuarios u ON u.id = a.usuario_id
  JOIN membresias m ON m.usuario_id = u.id AND m.estado = 'activa'
  LEFT JOIN usuarios e ON e.id = a.entrenador_id`;

function listarDeEntrenador(agrupacionId, entrenadorId) {
  return db.prepare(`SELECT ${COLUMNAS} ${BASE} WHERE m.agrupacion_id = ? AND a.entrenador_id = ? ORDER BY u.nombre`)
    .all(agrupacionId, entrenadorId);
}

function listarSinAsignar(agrupacionId) {
  return db.prepare(`SELECT ${COLUMNAS} ${BASE} WHERE m.agrupacion_id = ? AND a.entrenador_id IS NULL ORDER BY u.nombre`)
    .all(agrupacionId);
}

// Un alumno solo cuenta si su membresía activa es de esa agrupación
function buscar(alumnoId, agrupacionId) {
  return db.prepare(`SELECT ${COLUMNAS} ${BASE} WHERE u.id = ? AND m.agrupacion_id = ?`).get(alumnoId, agrupacionId);
}

// Cambia de entrenador (o lo deja sin asignar con null) y guarda el historial. Todo junto o nada.
function cambiarEntrenador(alumnoId, entrenadorId) {
  db.transaction(() => {
    db.prepare(`UPDATE historial_entrenador SET hasta = datetime('now') WHERE alumno_id = ? AND hasta IS NULL`).run(alumnoId);
    db.prepare('UPDATE alumnos SET entrenador_id = ? WHERE usuario_id = ?').run(entrenadorId, alumnoId);
    db.prepare('INSERT INTO historial_entrenador (alumno_id, entrenador_id) VALUES (?, ?)').run(alumnoId, entrenadorId);
  })();
}

function marcarCuota(alumnoId, estado) {
  db.prepare('UPDATE alumnos SET cuota_estado = ? WHERE usuario_id = ?').run(estado, alumnoId);
}

module.exports = { listarDeEntrenador, listarSinAsignar, buscar, cambiarEntrenador, marcarCuota };
