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
         p.id AS plan_id, p.nombre AS plan_nombre, p.max_alumnos,
         (SELECT u.nombre FROM membresias m JOIN usuarios u ON u.id = m.usuario_id
            WHERE m.agrupacion_id = a.id AND m.es_dueno = 1 AND m.estado = 'activa') AS dueno_nombre,
         (SELECT COUNT(*) FROM membresias m JOIN usuarios u ON u.id = m.usuario_id
            WHERE m.agrupacion_id = a.id AND m.estado = 'activa' AND u.rol = 'atleta') AS alumnos_activos,
         (SELECT COALESCE(SUM(c.cantidad), 0) FROM cupos_extra c
            WHERE c.agrupacion_id = a.id
              AND date('now') BETWEEN c.vigente_desde AND c.vigente_hasta) AS cupos_extra
       FROM agrupaciones a
       JOIN planes_suscripcion p ON p.id = a.plan_id
       ORDER BY a.nombre`
    )
    .all();
}

module.exports = { existePorNombreYLocalidad, buscarPorCodigoDueno, existeCodigo, crearConAlta, buscarPorId, listarParaSuperadmin };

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
