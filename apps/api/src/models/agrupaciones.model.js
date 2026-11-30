// Capa "model": consultas SQL sobre las agrupaciones. Sin reglas de negocio.
const db = require('../config/db');

// Dos agrupaciones pueden llamarse igual si están en localidades distintas.
// Una localidad vacía cuenta como "sin localidad" (y se compara con otra vacía).
function existePorNombreYLocalidad(nombre, localidad) {
  return !!db
    .prepare(
      `SELECT 1 FROM agrupaciones
       WHERE lower(nombre) = lower(?) AND lower(COALESCE(localidad, '')) = lower(?)`
    )
    .get(nombre, localidad || '');
}

function existeCodigo(codigo) {
  return !!db
    .prepare('SELECT 1 FROM agrupaciones WHERE codigo_invitacion = ? OR codigo_dueno = ?')
    .get(codigo, codigo);
}

// Crea la agrupación y deja constancia del alta en el historial de planes.
// Son dos inserts que van juntos: si uno falla, no se guarda ninguno (transacción).
function crearConAlta(datos, creadoPor) {
  const insertar = db.transaction(() => {
    const resultado = db
      .prepare(
        `INSERT INTO agrupaciones
           (nombre, localidad, dueno_email, codigo_invitacion, codigo_dueno, plan_id, vence_el)
         VALUES (?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        datos.nombre,
        datos.localidad,
        datos.duenoEmail,
        datos.codigoInvitacion,
        datos.codigoDueno,
        datos.planId,
        datos.venceEl
      );
    db.prepare(
      `INSERT INTO cambios_plan_agrupacion (agrupacion_id, plan_anterior, plan_nuevo, cambiado_por)
       VALUES (?, NULL, ?, ?)`
    ).run(resultado.lastInsertRowid, datos.planId, creadoPor);
    return resultado.lastInsertRowid;
  });
  return insertar();
}

// Busca la agrupación a la que corresponde un código de dueño que todavía no se usó.
function buscarPorCodigoDueno(codigo) {
  return db.prepare('SELECT id, dueno_email FROM agrupaciones WHERE codigo_dueno = ?').get(codigo);
}

// Fila completa de una agrupación (incluye los códigos): solo para el superadmin.
function buscarPorId(id) {
  return db.prepare('SELECT * FROM agrupaciones WHERE id = ?').get(id);
}

// Listado para el panel del superadmin: plan, dueño, alumnos en uso y cupos extra vigentes.
function listarParaSuperadmin() {
  return db
    .prepare(
      `SELECT
         a.id, a.nombre, a.localidad, a.estado, a.vence_el, a.dias_gracia, a.dueno_email,
         a.codigo_invitacion, a.codigo_dueno,
         p.id AS plan_id, p.nombre AS plan_nombre, p.max_alumnos, p.precio AS plan_precio, p.precio_cupo_extra,
         (SELECT u.nombre FROM membresias m JOIN usuarios u ON u.id = m.usuario_id
            WHERE m.agrupacion_id = a.id AND m.es_dueno = 1 AND m.estado = 'activa') AS dueno_nombre,
         (SELECT COUNT(*) FROM membresias m JOIN usuarios u ON u.id = m.usuario_id
            WHERE m.agrupacion_id = a.id AND m.estado = 'activa' AND u.rol = 'atleta') AS alumnos_activos,
         (SELECT COALESCE(SUM(c.cantidad), 0) FROM cupos_extra c
            WHERE c.agrupacion_id = a.id
              AND date('now') BETWEEN c.vigente_desde AND c.vigente_hasta) AS cupos_extra,
         -- USD/mes de los extras vigentes: el monto acordado si existe, y si no cantidad x tarifa del plan
         (SELECT COALESCE(SUM(COALESCE(c.monto_acordado, c.cantidad * p.precio_cupo_extra)), 0) FROM cupos_extra c
            WHERE c.agrupacion_id = a.id
              AND date('now') BETWEEN c.vigente_desde AND c.vigente_hasta) AS extras_mensual
       FROM agrupaciones a
       JOIN planes_suscripcion p ON p.id = a.plan_id
       ORDER BY a.nombre`
    )
    .all();
}

function cambiarEstado(id, estado) {
  db.prepare('UPDATE agrupaciones SET estado = ? WHERE id = ?').run(estado, id);
}

function cambiarVencimiento(id, venceEl) {
  db.prepare('UPDATE agrupaciones SET vence_el = ? WHERE id = ?').run(venceEl, id);
}

// El cambio de plan y su registro en el historial van juntos (transacción).
function cambiarPlan(id, planAnterior, planNuevo, superadminId) {
  db.transaction(() => {
    db.prepare('UPDATE agrupaciones SET plan_id = ? WHERE id = ?').run(planNuevo, id);
    db.prepare('INSERT INTO cambios_plan_agrupacion (agrupacion_id, plan_anterior, plan_nuevo, cambiado_por) VALUES (?, ?, ?, ?)')
      .run(id, planAnterior, planNuevo, superadminId);
  })();
}

function agregarCupoExtra(id, { cantidad, desde, hasta, monto, nota }, superadminId) {
  db.prepare(
    `INSERT INTO cupos_extra (agrupacion_id, cantidad, vigente_desde, vigente_hasta, monto_acordado, nota, creado_por)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(id, cantidad, desde, hasta, monto, nota, superadminId);
}

function listarCuposExtra(id) {
  return db.prepare('SELECT id, cantidad, vigente_desde, vigente_hasta, monto_acordado, nota FROM cupos_extra WHERE agrupacion_id = ? ORDER BY vigente_hasta DESC').all(id);
}

function historialPlanes(id) {
  return db
    .prepare(
      `SELECT c.cambiado_en, pa.nombre AS anterior, pn.nombre AS nuevo
       FROM cambios_plan_agrupacion c
       LEFT JOIN planes_suscripcion pa ON pa.id = c.plan_anterior
       JOIN planes_suscripcion pn ON pn.id = c.plan_nuevo
       WHERE c.agrupacion_id = ? ORDER BY c.id DESC`
    )
    .all(id);
}

module.exports = { cambiarEstado, cambiarVencimiento, cambiarPlan, agregarCupoExtra, listarCuposExtra, historialPlanes, existePorNombreYLocalidad, buscarPorCodigoDueno, existeCodigo, crearConAlta, buscarPorId, listarParaSuperadmin };

// Busca por código de invitación ignorando mayúsculas, guiones y espacios.
function buscarPorCodigoInvitacion(codigoNormalizado) {
  return db
    .prepare(
      `SELECT * FROM agrupaciones
       WHERE REPLACE(REPLACE(UPPER(codigo_invitacion), '-', ''), ' ', '') = ?`
    )
    .get(codigoNormalizado);
}
module.exports.buscarPorCodigoInvitacion = buscarPorCodigoInvitacion;
