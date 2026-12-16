/** @fileoverview Capa "model": consultas SQL sobre las agrupaciones. Sin reglas de negocio. */

const db = require('../config/db');

/**
 * Dos agrupaciones pueden llamarse igual si están en localidades distintas.
 * Una localidad vacía cuenta como "sin localidad" (y se compara con otra vacía).
 * @param {string} nombre
 * @param {?string} localidad
 * @returns {Promise<boolean>}
 */
async function existePorNombreYLocalidad(nombre, localidad) {
  return !!(await db
    .prepare(
      `SELECT 1 FROM agrupaciones
       WHERE lower(nombre) = lower(?) AND lower(COALESCE(localidad, '')) = lower(?)`
    )
    .get(nombre, localidad || ''));
}

/**
 * Indica si un código ya está usado, como invitación o como dueño.
 * @param {string} codigo
 * @returns {Promise<boolean>}
 */
async function existeCodigo(codigo) {
  return !!(await db
    .prepare('SELECT 1 FROM agrupaciones WHERE codigo_invitacion = ? OR codigo_dueno = ?')
    .get(codigo, codigo));
}

/**
 * Crea la agrupación y deja constancia del alta en el historial de planes.
 * Son dos inserts que van juntos: si uno falla, no se guarda ninguno (transacción).
 * @param {object} datos - nombre, localidad, duenoEmail, codigos, planId y venceEl.
 * @param {number} creadoPor - Id del superadmin.
 * @returns {Promise<number>} Id de la agrupación creada.
 */
async function crearConAlta(datos, creadoPor) {
  const insertar = db.transaction(async () => {
    const resultado = await db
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
    await db.prepare(
      `INSERT INTO cambios_plan_agrupacion (agrupacion_id, plan_anterior, plan_nuevo, cambiado_por)
       VALUES (?, NULL, ?, ?)`
    ).run(resultado.lastInsertRowid, datos.planId, creadoPor);
    return resultado.lastInsertRowid;
  });
  return insertar();
}

/**
 * Busca la agrupación a la que corresponde un código de dueño que todavía no se usó.
 * @param {string} codigo
 * @returns {Promise<{id: number, dueno_email: string}|undefined>}
 */
async function buscarPorCodigoDueno(codigo) {
  return db.prepare('SELECT id, dueno_email FROM agrupaciones WHERE codigo_dueno = ?').get(codigo);
}

/**
 * Fila completa de una agrupación (incluye los códigos): solo para el superadmin.
 * @param {number} id
 * @returns {Promise<object|undefined>}
 */
async function buscarPorId(id) {
  return db.prepare('SELECT * FROM agrupaciones WHERE id = ?').get(id);
}

/**
 * Listado para el panel del superadmin: plan, dueño, alumnos en uso y cupos extra vigentes.
 * @returns {Promise<object[]>}
 */
async function listarParaSuperadmin() {
  return db
    .prepare(
      `SELECT
         a.id, a.nombre, a.localidad, a.estado, a.vence_el, a.dias_gracia, a.dueno_email,
         a.codigo_invitacion, a.codigo_dueno,
         p.id AS plan_id, p.nombre AS plan_nombre, p.max_alumnos, p.precio AS plan_precio, p.precio_cupo_extra,
         (SELECT u.nombre FROM membresias m JOIN usuarios u ON u.id = m.usuario_id
            WHERE m.agrupacion_id = a.id AND m.es_dueno = 1 AND m.estado = 'activa') AS dueno_nombre,
         (SELECT COUNT(*) FROM membresias m JOIN usuarios u ON u.id = m.usuario_id
            LEFT JOIN alumnos al ON al.usuario_id = u.id
            WHERE m.agrupacion_id = a.id AND m.estado = 'activa' AND u.rol = 'atleta' AND al.archivado_en IS NULL) AS alumnos_activos,
         (SELECT COUNT(*) FROM membresias m JOIN usuarios u ON u.id = m.usuario_id
            WHERE m.agrupacion_id = a.id AND m.estado = 'activa' AND u.rol = 'entrenador') AS profesores_activos,
         (SELECT COALESCE(SUM(c.cantidad), 0) FROM cupos_extra c
            WHERE c.agrupacion_id = a.id
              AND hoy() BETWEEN c.vigente_desde AND c.vigente_hasta) AS cupos_extra,
         -- USD/mes de los extras vigentes: el monto acordado si existe, y si no cantidad x tarifa del plan
         (SELECT COALESCE(SUM(COALESCE(c.monto_acordado, c.cantidad * p.precio_cupo_extra)), 0) FROM cupos_extra c
            WHERE c.agrupacion_id = a.id
              AND hoy() BETWEEN c.vigente_desde AND c.vigente_hasta) AS extras_mensual
       FROM agrupaciones a
       JOIN planes_suscripcion p ON p.id = a.plan_id
       ORDER BY a.nombre`
    )
    .all();
}

/**
 * @param {number} id
 * @param {'activa'|'suspendida'} estado
 */
async function cambiarEstado(id, estado) {
  await db.prepare('UPDATE agrupaciones SET estado = ? WHERE id = ?').run(estado, id);
}

/**
 * @param {number} id
 * @param {string} venceEl - Fecha AAAA-MM-DD.
 */
async function cambiarVencimiento(id, venceEl) {
  await db.prepare('UPDATE agrupaciones SET vence_el = ? WHERE id = ?').run(venceEl, id);
}

/**
 * El cambio de plan y su registro en el historial van juntos (transacción).
 * @param {number} id
 * @param {number} planAnterior
 * @param {number} planNuevo
 * @param {number} superadminId
 */
async function cambiarPlan(id, planAnterior, planNuevo, superadminId) {
  await db.transaction(async () => {
    await db.prepare('UPDATE agrupaciones SET plan_id = ? WHERE id = ?').run(planNuevo, id);
    await db.prepare('INSERT INTO cambios_plan_agrupacion (agrupacion_id, plan_anterior, plan_nuevo, cambiado_por) VALUES (?, ?, ?, ?)')
      .run(id, planAnterior, planNuevo, superadminId);
  })();
}

/**
 * Registra cupos extra con su vigencia.
 * @param {number} id - Agrupación.
 * @param {{cantidad: number, desde: string, hasta: string, monto: ?number, nota: ?string}} datos
 * @param {number} superadminId
 */
async function agregarCupoExtra(id, { cantidad, desde, hasta, monto, nota }, superadminId) {
  await db.prepare(
    `INSERT INTO cupos_extra (agrupacion_id, cantidad, vigente_desde, vigente_hasta, monto_acordado, nota, creado_por)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(id, cantidad, desde, hasta, monto, nota, superadminId);
}

/**
 * Cupos extra de la agrupación, vigentes o no.
 * @param {number} id
 * @returns {Promise<object[]>}
 */
async function listarCuposExtra(id) {
  return db.prepare('SELECT id, cantidad, vigente_desde, vigente_hasta, monto_acordado, nota FROM cupos_extra WHERE agrupacion_id = ? ORDER BY vigente_hasta DESC').all(id);
}

/**
 * Cambios de plan de la agrupación, del más nuevo al más viejo.
 * @param {number} id
 * @returns {Promise<object[]>}
 */
async function historialPlanes(id) {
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

/**
 * Busca por código de invitación ignorando mayúsculas, guiones y espacios.
 * @param {string} codigoNormalizado - En mayúsculas y sin guiones ni espacios.
 * @returns {Promise<object|undefined>}
 */
async function buscarPorCodigoInvitacion(codigoNormalizado) {
  return db
    .prepare(
      `SELECT * FROM agrupaciones
       WHERE REPLACE(REPLACE(UPPER(codigo_invitacion), '-', ''), ' ', '') = ?`
    )
    .get(codigoNormalizado);
}
module.exports.buscarPorCodigoInvitacion = buscarPorCodigoInvitacion;
