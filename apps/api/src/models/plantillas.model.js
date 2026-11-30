// Capa "model": SQL de las plantillas de plan (planes con es_plantilla = 1) y su contenido.
const db = require('../config/db');

function listar(agrupacionId) {
  return db
    .prepare(
      `SELECT p.id, p.nombre, p.creado_por, u.nombre AS creador,
              (SELECT COUNT(*) FROM planes c WHERE c.plantilla_origen_id = p.id) AS usos
       FROM planes p JOIN usuarios u ON u.id = p.creado_por
       WHERE p.agrupacion_id = ? AND p.es_plantilla = 1
       ORDER BY p.nombre`
    )
    .all(agrupacionId);
}

function buscar(id, agrupacionId) {
  return db
    .prepare('SELECT * FROM planes WHERE id = ? AND agrupacion_id = ? AND es_plantilla = 1')
    .get(id, agrupacionId);
}

function crear({ agrupacionId, creadoPor, nombre }) {
  return db
    .prepare('INSERT INTO planes (agrupacion_id, creado_por, nombre, es_plantilla) VALUES (?, ?, ?, 1)')
    .run(agrupacionId, creadoPor, nombre).lastInsertRowid;
}

// Días y bloques del plan, ya ordenados
function leerContenido(planId) {
  const dias = db
    .prepare('SELECT id, semana, dia, titulo, es_descanso FROM plan_sesiones WHERE plan_id = ? ORDER BY semana, dia')
    .all(planId);
  const bloques = db
    .prepare(
      `SELECT b.sesion_id, b.ejercicio_id, e.nombre AS ejercicio_nombre, b.series, b.cantidad, b.unidad,
              b.descanso_seg, b.intensidad, b.indicaciones
       FROM sesion_ejercicios b
       JOIN plan_sesiones s ON s.id = b.sesion_id
       JOIN ejercicios e ON e.id = b.ejercicio_id
       WHERE s.plan_id = ? ORDER BY b.sesion_id, b.orden`
    )
    .all(planId);
  return { dias, bloques };
}

// Cuántos de estos ejercicios pertenecen a la agrupación (para no aceptar ids de otra)
function contarEjerciciosDe(agrupacionId, ids) {
  if (!ids.length) return 0;
  const marcas = ids.map(() => '?').join(',');
  return db
    .prepare(`SELECT COUNT(*) AS n FROM ejercicios WHERE agrupacion_id = ? AND id IN (${marcas})`)
    .get(agrupacionId, ...ids).n;
}

// Guarda todo el contenido de una vez (o todo, o nada).
// Los días se reconocen por (semana, dia): si el día ya existía se actualiza y conserva su seguimiento
// (sesiones_realizadas); los bloques de cada día sí se reescriben completos.
function reemplazarContenido(planId, { nombre, indicaciones, dias }) {
  db.transaction(() => {
    db.prepare('UPDATE planes SET nombre = ?, indicaciones = ? WHERE id = ?').run(nombre, indicaciones, planId);
    const existentes = new Map(
      db.prepare('SELECT id, semana, dia FROM plan_sesiones WHERE plan_id = ?').all(planId).map((f) => [`${f.semana}-${f.dia}`, f.id])
    );
    const actualizar = db.prepare('UPDATE plan_sesiones SET titulo = ?, es_descanso = ? WHERE id = ?');
    const nuevoDia = db.prepare('INSERT INTO plan_sesiones (plan_id, semana, dia, titulo, es_descanso) VALUES (?, ?, ?, ?, ?)');
    const borrarBloques = db.prepare('DELETE FROM sesion_ejercicios WHERE sesion_id = ?');
    const nuevoBloque = db.prepare(
      `INSERT INTO sesion_ejercicios
         (sesion_id, ejercicio_id, orden, series, cantidad, unidad, descanso_seg, intensidad, indicaciones)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const d of dias) {
      const clave = `${d.semana}-${d.dia}`;
      let sesionId = existentes.get(clave);
      if (sesionId) {
        actualizar.run(d.titulo, d.esDescanso ? 1 : 0, sesionId);
        borrarBloques.run(sesionId);
        existentes.delete(clave); // lo que quede en el mapa al final son días que ya no están
      } else {
        sesionId = nuevoDia.run(planId, d.semana, d.dia, d.titulo, d.esDescanso ? 1 : 0).lastInsertRowid;
      }
      d.bloques.forEach((bl, i) =>
        nuevoBloque.run(sesionId, bl.ejercicioId, i + 1, bl.series, bl.cantidad, bl.unidad, bl.descansoSeg, bl.intensidad, bl.indicaciones)
      );
    }
    for (const id of existentes.values()) db.prepare('DELETE FROM plan_sesiones WHERE id = ?').run(id);
  })();
}

// ---- Planes de alumno (copias de una plantilla) ----

function buscarPlan(id, agrupacionId) {
  return db.prepare('SELECT * FROM planes WHERE id = ? AND agrupacion_id = ? AND es_plantilla = 0').get(id, agrupacionId);
}

// Todos los planes de un alumno que siguen "vivos" (borradores y asignados), del más nuevo al más viejo
function listarPlanesDeAlumno(alumnoId) {
  return db
    .prepare(
      `SELECT * FROM planes WHERE alumno_id = ? AND es_plantilla = 0 AND estado IN ('borrador', 'activo')
       ORDER BY COALESCE(fecha_inicio, '9999-12-31') DESC, id DESC`
    )
    .all(alumnoId);
}

// Plan asignado (activo) del alumno cuyas fechas se cruzan con [inicio, fin]
function buscarSuperpuesto(alumnoId, inicio, fin, excluirId) {
  return db
    .prepare(
      `SELECT * FROM planes
       WHERE alumno_id = ? AND es_plantilla = 0 AND estado = 'activo' AND id <> ?
         AND fecha_inicio <= ? AND fecha_fin >= ?`
    )
    .get(alumnoId, excluirId, fin, inicio);
}

// Copia la plantilla (días y bloques) como plan individual en borrador
function copiarParaAlumno(plantilla, alumnoId, creadoPor) {
  return db.transaction(() => {
    const planId = db
      .prepare(
        `INSERT INTO planes (agrupacion_id, creado_por, nombre, es_plantilla, plantilla_origen_id, alumno_id, estado, indicaciones)
         VALUES (?, ?, ?, 0, ?, ?, 'borrador', ?)`
      )
      .run(plantilla.agrupacion_id, creadoPor, plantilla.nombre, plantilla.id, alumnoId, plantilla.indicaciones).lastInsertRowid;
    const dias = db.prepare('SELECT * FROM plan_sesiones WHERE plan_id = ? ORDER BY semana, dia').all(plantilla.id);
    const nuevoDia = db.prepare('INSERT INTO plan_sesiones (plan_id, semana, dia, titulo, es_descanso) VALUES (?, ?, ?, ?, ?)');
    const bloques = db.prepare('SELECT * FROM sesion_ejercicios WHERE sesion_id = ? ORDER BY orden');
    const nuevoBloque = db.prepare(
      `INSERT INTO sesion_ejercicios
         (sesion_id, ejercicio_id, orden, series, cantidad, unidad, descanso_seg, intensidad, indicaciones)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const d of dias) {
      const sesionId = nuevoDia.run(planId, d.semana, d.dia, d.titulo, d.es_descanso).lastInsertRowid;
      for (const b of bloques.all(d.id)) {
        nuevoBloque.run(sesionId, b.ejercicio_id, b.orden, b.series, b.cantidad, b.unidad, b.descanso_seg, b.intensidad, b.indicaciones);
      }
    }
    return planId;
  })();
}

function activar(id, fechaInicio, fechaFin) {
  db.prepare(`UPDATE planes SET estado = 'activo', fecha_inicio = ?, fecha_fin = ? WHERE id = ?`).run(fechaInicio, fechaFin, id);
}

// Finalizar antes de tiempo: si el plan seguía hasta más adelante, se recorta a hoy para liberar esas fechas
function finalizar(id, hoy) {
  db.prepare(`UPDATE planes SET estado = 'finalizado', fecha_fin = MIN(COALESCE(fecha_fin, ?), ?) WHERE id = ?`).run(hoy, hoy, id);
}

function cambiarEstado(id, estado) {
  db.prepare('UPDATE planes SET estado = ? WHERE id = ?').run(estado, id);
}

function eliminar(id) {
  db.prepare('DELETE FROM planes WHERE id = ?').run(id);
}

module.exports = {
  listar, buscar, crear, leerContenido, contarEjerciciosDe, reemplazarContenido, eliminar,
  buscarPlan, listarPlanesDeAlumno, buscarSuperpuesto, copiarParaAlumno, activar, finalizar, cambiarEstado,
};
