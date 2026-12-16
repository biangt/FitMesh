/** @fileoverview Capa "service": reglas de negocio de las agrupaciones. */

const agrupaciones = require('../models/agrupaciones.model');
const planes = require('../models/planesSuscripcion.model');
const { generarCodigo } = require('../utils/codigos');
const httpError = require('../utils/httpError');
const notificar = require('./notificaciones.service');
const { hoy } = require('../utils/fechas'); // fecha de hoy en horario de Argentina

/**
 * ¿Es una fecha real con formato AAAA-MM-DD? ("2027-02-30" no lo es)
 * @param {string} texto
 * @returns {boolean}
 */
function esFechaValida(texto) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto || '')) return false;
  const fecha = new Date(texto + 'T00:00:00Z');
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === texto;
}

/**
 * Genera un código que no exista todavía en ninguna agrupación
 * @returns {Promise<string>}
 * @throws {Error} 500 si no consigue uno libre en 10 intentos.
 */
async function codigoNuevo() {
  for (let intento = 0; intento < 10; intento++) {
    const codigo = generarCodigo();
    if (!await agrupaciones.existeCodigo(codigo)) return codigo;
  }
  throw httpError(500, 'No se pudo generar un código único, probá de nuevo');
}

const { estadoEfectivo } = require('../utils/estadoAgrupacion');

/**
 * El superadmin da de alta una agrupación para un cliente que todavía no se registró.
 * Devuelve los dos códigos: el de invitación (para alumnos y profes) y el de dueño (de un solo uso).
 * @param {{nombre: string, localidad: ?string, duenoEmail: string, planId: number, venceEl: string}} datos
 * @param {number} superadminId
 * @returns {Promise<object>}
 * @throws {Error} 400 datos inválidos, 409 nombre repetido.
 */
async function crear({ nombre, localidad, duenoEmail, planId, venceEl }, superadminId) {
  nombre = (nombre || '').trim();
  localidad = (localidad || '').trim() || null;
  duenoEmail = (duenoEmail || '').trim().toLowerCase();

  if (!nombre) throw httpError(400, 'El nombre de la agrupación es obligatorio');
  if (!duenoEmail || !duenoEmail.includes('@')) {
    throw httpError(400, 'El email de la persona dueña no es válido');
  }
  if (!esFechaValida(venceEl)) {
    throw httpError(400, 'La fecha de vencimiento debe tener el formato AAAA-MM-DD');
  }
  if (venceEl < hoy()) {
    throw httpError(400, 'La fecha de vencimiento no puede ser anterior a hoy');
  }

  const plan = await planes.buscarPorId(planId);
  if (!plan || !plan.activo) throw httpError(400, 'El plan elegido no existe o no está activo');

  if (await agrupaciones.existePorNombreYLocalidad(nombre, localidad)) {
    throw httpError(409, 'Ya existe una agrupación con ese nombre en esa localidad');
  }

  const id = await agrupaciones.crearConAlta(
    {
      nombre,
      localidad,
      duenoEmail,
      planId: plan.id,
      venceEl,
      codigoInvitacion: await codigoNuevo(),
      codigoDueno: await codigoNuevo(),
    },
    superadminId
  );

  const fila = await agrupaciones.buscarPorId(id);
  const creada = {
    id: fila.id,
    nombre: fila.nombre,
    localidad: fila.localidad,
    duenoEmail: fila.dueno_email,
    plan: { id: plan.id, nombre: plan.nombre, maxAlumnos: plan.max_alumnos },
    estado: estadoEfectivo(fila),
    venceEl: fila.vence_el,
    codigoInvitacion: fila.codigo_invitacion,
    codigoDueno: fila.codigo_dueno,
  };
  await notificar.agrupacionCreada(creada);
  return creada;
}

/** Redondea a 2 decimales. */
const redondear = (n) => Math.round(n * 100) / 100;

/**
 * Todas las agrupaciones con estado efectivo, límite y total mensual.
 * @returns {Promise<object[]>}
 */
async function listar() {
  return (await agrupaciones.listarParaSuperadmin()).map((fila) => ({
    id: fila.id,
    nombre: fila.nombre,
    localidad: fila.localidad,
    dueno: fila.dueno_nombre || null, // null = todavía nadie canjeó el código de dueño
    duenoEmail: fila.dueno_email,
    plan: { id: fila.plan_id, nombre: fila.plan_nombre, maxAlumnos: fila.max_alumnos },
    cuposExtra: fila.cupos_extra,
    limiteEfectivo: fila.max_alumnos + fila.cupos_extra,
    // Plata (USD por mes): plan + extras vigentes
    precioPlan: fila.plan_precio,
    tarifaCupoExtra: fila.precio_cupo_extra,
    extrasMensual: redondear(fila.extras_mensual),
    totalMensual: redondear(fila.plan_precio + fila.extras_mensual),
    alumnosActivos: fila.alumnos_activos,
    profesoresActivos: fila.profesores_activos,
    estado: estadoEfectivo(fila),
    estadoManual: fila.estado,
    venceEl: fila.vence_el,
    codigoInvitacion: fila.codigo_invitacion,
    codigoDueno: fila.codigo_dueno || null, // null = ya fue canjeado
  }));
}

/**
 * @param {number|string} id
 * @returns {Promise<object>}
 * @throws {Error} 404 si no existe.
 */
async function existente(id) {
  const fila = await agrupaciones.buscarPorId(Number(id));
  if (!fila) throw httpError(404, 'La agrupación no existe');
  return fila;
}

/** Una agrupación con el mismo formato que la lista. */
const detalle = async (id) => (await listar()).find((a) => a.id === Number(id));

/**
 * Planes de suscripción activos.
 * @returns {Promise<object[]>}
 */
async function planesDisponibles() {
  return (await planes.listarActivos()).map((p) => ({ id: p.id, nombre: p.nombre, maxAlumnos: p.max_alumnos, precio: p.precio, precioCupoExtra: p.precio_cupo_extra }));
}

/**
 * Suspender es manual y se respeta siempre; reactivar vuelve a "activa" (el vencimiento sigue mandando).
 * @param {number|string} id
 * @returns {Promise<object>}
 */
async function suspender(id) {
  await existente(id);
  await agrupaciones.cambiarEstado(Number(id), 'suspendida');
  await notificar.estadoAgrupacion(Number(id), 'suspendida');
  return detalle(id);
}

/**
 * @param {number|string} id
 * @returns {Promise<object>}
 */
async function reactivar(id) {
  await existente(id);
  await agrupaciones.cambiarEstado(Number(id), 'activa');
  await notificar.estadoAgrupacion(Number(id), 'reactivada');
  return detalle(id);
}

/**
 * Cambia la fecha de vencimiento.
 * @param {number|string} id
 * @param {{venceEl: string}} datos
 * @returns {Promise<object>}
 */
async function renovar(id, { venceEl }) {
  await existente(id);
  if (!esFechaValida(venceEl)) throw httpError(400, 'La fecha de vencimiento debe tener el formato AAAA-MM-DD');
  if (venceEl < hoy()) throw httpError(400, 'La nueva fecha no puede ser anterior a hoy');
  await agrupaciones.cambiarVencimiento(Number(id), venceEl);
  await notificar.estadoAgrupacion(Number(id), 'renovada');
  return detalle(id);
}

/**
 * Cambia el plan de suscripción.
 * @param {number|string} id
 * @param {{planId: number}} datos
 * @param {number} superadminId
 * @returns {Promise<object>}
 */
async function cambiarPlan(id, { planId }, superadminId) {
  const fila = await existente(id);
  const plan = await planes.buscarPorId(Number(planId));
  if (!plan || !plan.activo) throw httpError(400, 'El plan elegido no existe o no está activo');
  if (plan.id === fila.plan_id) throw httpError(400, 'La agrupación ya tiene ese plan');
  await agrupaciones.cambiarPlan(fila.id, fila.plan_id, plan.id, superadminId);
  return detalle(id);
}

/**
 * Valida y agrega cupos extra.
 * @param {number|string} id
 * @param {object} datos - cantidad, desde, hasta, monto y nota.
 * @param {number} superadminId
 * @returns {Promise<object>}
 */
async function agregarCupos(id, { cantidad, desde, hasta, monto, nota }, superadminId) {
  await existente(id);
  cantidad = Number(cantidad);
  desde = desde || hoy();
  if (!Number.isInteger(cantidad) || cantidad < 1 || cantidad > 1000) throw httpError(400, 'La cantidad de cupos debe ser un entero entre 1 y 1000');
  if (!esFechaValida(desde) || !esFechaValida(hasta)) throw httpError(400, 'Las fechas deben tener el formato AAAA-MM-DD');
  if (hasta < desde) throw httpError(400, 'La fecha "hasta" no puede ser anterior a "desde"');
  const m = monto === '' || monto === null || monto === undefined ? null : Number(String(monto).replace(',', '.'));
  if (m !== null && !(m >= 0)) throw httpError(400, 'El monto no es válido');
  await agrupaciones.agregarCupoExtra(Number(id), { cantidad, desde, hasta, monto: m, nota: String(nota || '').trim().slice(0, 300) || null }, superadminId);
  return detalle(id);
}

/**
 * Todo lo que el superadmin necesita para revisar una agrupación (cupos y cambios de plan).
 * @param {number|string} id
 * @returns {Promise<{cupos: object[], cambiosDePlan: object[]}>}
 */
async function historial(id) {
  const fila = await existente(id);
  const tarifa = (await planes.buscarPorId(fila.plan_id)).precio_cupo_extra;
  return {
    cupos: (await agrupaciones.listarCuposExtra(Number(id))).map((c) => ({
      id: c.id, cantidad: c.cantidad, desde: c.vigente_desde, hasta: c.vigente_hasta,
      monto: c.monto_acordado, montoMensual: redondear(c.monto_acordado ?? c.cantidad * tarifa), nota: c.nota || '', vigente: hoy() >= c.vigente_desde && hoy() <= c.vigente_hasta,
    })),
    cambiosDePlan: (await agrupaciones.historialPlanes(Number(id))).map((c) => ({ fecha: c.cambiado_en.slice(0, 10), anterior: c.anterior, nuevo: c.nuevo })),
  };
}

module.exports = { crear, listar, estadoEfectivo, planesDisponibles, suspender, reactivar, renovar, cambiarPlan, agregarCupos, historial };
