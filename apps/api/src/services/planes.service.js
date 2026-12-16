/**
 * @fileoverview Capa "service": planes individuales de cada alumno (copias de una plantilla).
 * Solo el profesor asignado al alumno puede armarle, ajustarle y activarle el plan.
 */

const httpError = require('../utils/httpError');
const notificar = require('./notificaciones.service');
const seguimiento = require('../models/seguimiento.model');
const { progresoDe } = require('../utils/progreso');
const plantillas = require('../models/plantillas.model');
const alumnos = require('../models/alumnos.model');
const plantillasService = require('./plantillas.service');

const { hoy, esFecha, sumarDias, formatear } = require('../utils/fechas');

/**
 * Situación del plan, calculada con las fechas (no hace falta que nadie la cambie a mano):
 *   borrador | programado (empieza más adelante) | en_curso | terminado | finalizado | cancelado
 * @param {object} plan
 * @returns {string}
 */
function situacionDe(plan) {
  if (plan.estado !== 'activo') return plan.estado;
  const h = hoy();
  if (plan.fecha_fin < h) return 'terminado';
  if (plan.fecha_inicio > h) return 'programado';
  return 'en_curso';
}

/**
 * El alumno tiene que ser de MI agrupación y estar asignado a mí
 * @param {number} usuarioId - Id del usuario logueado (viene del token).
 * @param {number} alumnoId
 * @returns {Promise<{m: object, alumno: object}>}
 * @throws {Error} 404
 */
async function alumnoMio(usuarioId, alumnoId) {
  const m = await plantillasService.contexto(usuarioId);
  const alumno = await alumnos.buscar(alumnoId, m.agrupacionId);
  if (!alumno || alumno.entrenador_id !== usuarioId) throw httpError(404, 'Ese alumno no es tuyo');
  return { m, alumno };
}

/**
 * El plan tiene que ser de un alumno mío
 * @param {number} usuarioId - Id del usuario logueado (viene del token).
 * @param {number} planId
 * @returns {Promise<{m: object, plan: object, alumno: object}>}
 * @throws {Error} 404
 */
async function planMio(usuarioId, planId) {
  const m = await plantillasService.contexto(usuarioId);
  const plan = await plantillas.buscarPlan(planId, m.agrupacionId);
  if (!plan) throw httpError(404, 'Plan no encontrado');
  const { alumno } = await alumnoMio(usuarioId, plan.alumno_id);
  return { m, plan, alumno };
}

/**
 * Arma la respuesta de un plan con fechas, alumno y situación.
 * @param {object} plan
 * @param {object} alumno
 * @returns {Promise<object>}
 */
async function formato(plan, alumno) {
  return {
    ...await plantillasService.armar(plan),
    estado: plan.estado, fechaInicio: plan.fecha_inicio, fechaFin: plan.fecha_fin,
    plantillaOrigenId: plan.plantilla_origen_id,
    alumno: { id: alumno.id, nombre: alumno.nombre },
    situacion: situacionDe(plan),
    puedeEditar: ['borrador', 'programado', 'en_curso'].includes(situacionDe(plan)),
  };
}

/**
 * Lista de planes del alumno + la fecha que conviene proponer para el próximo (el día después de que termine el último)
 * @param {number} usuarioId - Id del usuario logueado (viene del token).
 * @param {number} alumnoId
 * @returns {Promise<object>}
 */
async function delAlumno(usuarioId, alumnoId) {
  const { alumno } = await alumnoMio(usuarioId, alumnoId);
  const planes = await plantillas.listarPlanesDeAlumno(alumno.id);
  const h = hoy();
  const ultimoFin = planes.filter((p) => p.estado === 'activo' && p.fecha_fin >= h).map((p) => p.fecha_fin).sort().pop();
  return {
    alumno: { id: alumno.id, nombre: alumno.nombre },
    planes: await Promise.all(planes.map(async (p) => ({
      id: p.id, nombre: p.nombre, situacion: situacionDe(p), fechaInicio: p.fecha_inicio, fechaFin: p.fecha_fin,
      progreso: ['en_curso', 'terminado', 'finalizado'].includes(situacionDe(p)) ? progresoDe(await seguimiento.progresoDePlan(p.id)) : null,
    }))),
    sugerenciaInicio: ultimoFin ? sumarDias(ultimoFin, 1) : h,
  };
}

/**
 * Crea un borrador copiando una plantilla.
 * @param {number} usuarioId - Id del usuario logueado (viene del token).
 * @param {number} alumnoId
 * @param {number} plantillaId
 * @returns {Promise<object>}
 */
async function crearParaAlumno(usuarioId, alumnoId, plantillaId) {
  const { m, alumno } = await alumnoMio(usuarioId, alumnoId);
  const plantilla = await plantillas.buscar(Number(plantillaId), m.agrupacionId);
  if (!plantilla) throw httpError(404, 'Plantilla no encontrada');
  const id = await plantillas.copiarParaAlumno(plantilla, alumno.id, usuarioId);
  return await obtener(usuarioId, id);
}

/**
 * @param {number} usuarioId - Id del usuario logueado (viene del token).
 * @param {number} planId
 * @returns {Promise<object>}
 */
async function obtener(usuarioId, planId) {
  const { plan, alumno } = await planMio(usuarioId, planId);
  return await formato(plan, alumno);
}

/**
 * Guarda cambios de un plan que todavía se puede editar.
 * @param {number} usuarioId - Id del usuario logueado (viene del token).
 * @param {number} planId
 * @param {object} datos
 */
async function guardar(usuarioId, planId, datos) {
  const { m, plan } = await planMio(usuarioId, planId);
  if (!['borrador', 'programado', 'en_curso'].includes(situacionDe(plan))) throw httpError(409, 'Ese plan ya no se puede modificar');
  await plantillasService.guardarContenido(plan, m.agrupacionId, datos);
}

/**
 * "Asignar plan": pasa de borrador a activo. El plan dura 4 semanas desde la fecha de inicio.
 * @param {number} usuarioId - Id del usuario logueado (viene del token).
 * @param {number} planId
 * @param {string} fechaInicio
 * @throws {Error} 409 si se cruza con otro plan.
 */
async function activar(usuarioId, planId, fechaInicio) {
  const { plan, alumno } = await planMio(usuarioId, planId);
  if (plan.estado !== 'borrador') throw httpError(409, 'Ese plan ya fue asignado');
  if (!esFecha(fechaInicio)) throw httpError(400, 'La fecha de inicio debe tener el formato AAAA-MM-DD');
  const fechaFin = sumarDias(fechaInicio, 27);
  const choque = await plantillas.buscarSuperpuesto(alumno.id, fechaInicio, fechaFin, plan.id);
  if (choque) {
    // Además del mensaje, devolvemos los datos para que la pantalla ofrezca salidas (otra fecha, finalizar o cancelar el otro plan)
    const planes = await plantillas.listarPlanesDeAlumno(alumno.id);
    const h = hoy();
    const ultimoFin = planes.filter((p) => p.estado === 'activo' && p.id !== plan.id && p.fecha_fin >= h).map((p) => p.fecha_fin).sort().pop();
    throw httpError(409, `Se cruza con el plan "${choque.nombre}" del ${formatear(choque.fecha_inicio)} al ${formatear(choque.fecha_fin)}`, {
      codigo: 'PLAN_SUPERPUESTO',
      datos: {
        choque: { id: choque.id, nombre: choque.nombre, fechaInicio: choque.fecha_inicio, fechaFin: choque.fecha_fin, situacion: situacionDe(choque) },
        sugerenciaDespues: sumarDias(ultimoFin, 1),   // empezar cuando termine el último plan
        sugerenciaFinalizando: sumarDias(h, 1),       // si se finaliza el actual hoy, el nuevo puede empezar mañana
      },
    });
  }
  const { dias } = await plantillas.leerContenido(plan.id);
  if (!dias.some((d) => !d.es_descanso)) throw httpError(400, 'El plan necesita al menos un día de entrenamiento');
  await plantillas.activar(plan.id, fechaInicio, fechaFin);
  await notificar.planAsignado(alumno.id, plan.nombre, formatear(fechaInicio), fechaInicio > hoy());
}

/**
 * Termina hoy un plan en curso.
 * @param {number} usuarioId - Id del usuario logueado (viene del token).
 * @param {number} planId
 */
async function finalizar(usuarioId, planId) {
  const { plan, alumno } = await planMio(usuarioId, planId);
  if (situacionDe(plan) !== 'en_curso') throw httpError(409, 'Solo se puede finalizar un plan que está en curso');
  await plantillas.finalizar(plan.id, hoy());
  await notificar.planTerminado(alumno.id, plan.nombre, 'finalizado');
}

/**
 * Descartar un borrador o cancelar un plan activo (queda guardado como 'cancelado')
 * @param {number} usuarioId - Id del usuario logueado (viene del token).
 * @param {number} planId
 */
async function cancelar(usuarioId, planId) {
  const { plan, alumno } = await planMio(usuarioId, planId);
  const antes = situacionDe(plan);
  if (!['borrador', 'programado', 'en_curso'].includes(antes)) throw httpError(409, 'Ese plan ya terminó');
  await plantillas.cambiarEstado(plan.id, 'cancelado');
  if (antes !== 'borrador') await notificar.planTerminado(alumno.id, plan.nombre, 'cancelado');
}

module.exports = { situacionDe, delAlumno, crearParaAlumno, obtener, guardar, activar, finalizar, cancelar };
