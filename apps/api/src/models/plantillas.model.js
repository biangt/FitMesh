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

// Guarda todo el contenido de una vez: borra los días viejos y escribe los nuevos (o todo, o nada)
function reemplazarContenido(planId, { nombre, indicaciones, dias }) {
  db.transaction(() => {
    db.prepare('UPDATE planes SET nombre = ?, indicaciones = ? WHERE id = ?').run(nombre, indicaciones, planId);
    db.prepare('DELETE FROM plan_sesiones WHERE plan_id = ?').run(planId);
    const nuevoDia = db.prepare(
      'INSERT INTO plan_sesiones (plan_id, semana, dia, titulo, es_descanso) VALUES (?, ?, ?, ?, ?)'
    );
    const nuevoBloque = db.prepare(
      `INSERT INTO sesion_ejercicios
         (sesion_id, ejercicio_id, orden, series, cantidad, unidad, descanso_seg, intensidad, indicaciones)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const d of dias) {
      const sesionId = nuevoDia.run(planId, d.semana, d.dia, d.titulo, d.esDescanso ? 1 : 0).lastInsertRowid;
      d.bloques.forEach((b, i) =>
        nuevoBloque.run(sesionId, b.ejercicioId, i + 1, b.series, b.cantidad, b.unidad, b.descansoSeg, b.intensidad, b.indicaciones)
      );
    }
  })();
}

function eliminar(id) {
  db.prepare('DELETE FROM planes WHERE id = ?').run(id);
}

module.exports = { listar, buscar, crear, leerContenido, contarEjerciciosDe, reemplazarContenido, eliminar };
