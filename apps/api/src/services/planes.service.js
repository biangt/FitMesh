// Capa "service": planes individuales de cada alumno (copias de una plantilla).
// Solo el profesor asignado al alumno puede armarle, ajustarle y activarle el plan.
const httpError = require('../utils/httpError');
const notificar = require('./notificaciones.service');
const seguimiento = require('../models/seguimiento.model');
const { progresoDe } = require('../utils/progreso');
const plantillas = require('../models/plantillas.model');
const alumnos = require('../models/alumnos.model');
const plantillasService = require('./plantillas.service');

const { hoy, esFecha, sumarDias, formatear } = require('../utils/fechas');

// Situación del plan, calculada con las fechas (no hace falta que nadie la cambie a mano):
//   borrador | programado (empieza más adelante) | en_curso | terminado | finalizado | cancelado
function situacionDe(plan) {
  if (plan.estado !== 'activo') return plan.estado;
  const h = hoy();
  if (plan.fecha_fin < h) return 'terminado';
  if (plan.fecha_inicio > h) return 'programado';
  return 'en_curso';
}

// El alumno tiene que ser de MI agrupación y estar asignado a mí
function alumnoMio(usuarioId, alumnoId) {
  const m = plantillasService.contexto(usuarioId);
  const alumno = alumnos.buscar(alumnoId, m.agrupacionId);
  if (!alumno || alumno.entrenador_id !== usuarioId) throw httpError(404, 'Ese alumno no es tuyo');
  return { m, alumno };
}

// El plan tiene que ser de un alumno mío
function planMio(usuarioId, planId) {
  const m = plantillasService.contexto(usuarioId);
  const plan = plantillas.buscarPlan(planId, m.agrupacionId);
  if (!plan) throw httpError(404, 'Plan no encontrado');
  const { alumno } = alumnoMio(usuarioId, plan.alumno_id);
  return { m, plan, alumno };
}

function formato(plan, alumno) {
  return {
    ...plantillasService.armar(plan),
    estado: plan.estado, fechaInicio: plan.fecha_inicio, fechaFin: plan.fecha_fin,
    plantillaOrigenId: plan.plantilla_origen_id,
    alumno: { id: alumno.id, nombre: alumno.nombre },
    situacion: situacionDe(plan),
    puedeEditar: ['borrador', 'programado', 'en_curso'].includes(situacionDe(plan)),
  };
}

// Lista de planes del alumno + la fecha que conviene proponer para el próximo (el día después de que termine el último)
function delAlumno(usuarioId, alumnoId) {
  const { alumno } = alumnoMio(usuarioId, alumnoId);
  const planes = plantillas.listarPlanesDeAlumno(alumno.id);
  const h = hoy();
  const ultimoFin = planes.filter((p) => p.estado === 'activo' && p.fecha_fin >= h).map((p) => p.fecha_fin).sort().pop();
  return {
    alumno: { id: alumno.id, nombre: alumno.nombre },
    planes: planes.map((p) => ({
      id: p.id, nombre: p.nombre, situacion: situacionDe(p), fechaInicio: p.fecha_inicio, fechaFin: p.fecha_fin,
      progreso: ['en_curso', 'terminado', 'finalizado'].includes(situacionDe(p)) ? progresoDe(seguimiento.progresoDePlan(p.id)) : null,
    })),
    sugerenciaInicio: ultimoFin ? sumarDias(ultimoFin, 1) : h,
  };
}

function crearParaAlumno(usuarioId, alumnoId, plantillaId) {
  const { m, alumno } = alumnoMio(usuarioId, alumnoId);
  const plantilla = plantillas.buscar(Number(plantillaId), m.agrupacionId);
  if (!plantilla) throw httpError(404, 'Plantilla no encontrada');
  const id = plantillas.copiarParaAlumno(plantilla, alumno.id, usuarioId);
  return obtener(usuarioId, id);
}

function obtener(usuarioId, planId) {
  const { plan, alumno } = planMio(usuarioId, planId);
  return formato(plan, alumno);
}

function guardar(usuarioId, planId, datos) {
  const { m, plan } = planMio(usuarioId, planId);
  if (!['borrador', 'programado', 'en_curso'].includes(situacionDe(plan))) throw httpError(409, 'Ese plan ya no se puede modificar');
  plantillasService.guardarContenido(plan, m.agrupacionId, datos);
}

// "Asignar plan": pasa de borrador a activo. El plan dura 4 semanas desde la fecha de inicio.
function activar(usuarioId, planId, fechaInicio) {
  const { plan, alumno } = planMio(usuarioId, planId);
  if (plan.estado !== 'borrador') throw httpError(409, 'Ese plan ya fue asignado');
  if (!esFecha(fechaInicio)) throw httpError(400, 'La fecha de inicio debe tener el formato AAAA-MM-DD');
  const fechaFin = sumarDias(fechaInicio, 27);
  const choque = plantillas.buscarSuperpuesto(alumno.id, fechaInicio, fechaFin, plan.id);
  if (choque) {
    throw httpError(409, `Se cruza con el plan "${choque.nombre}" del ${formatear(choque.fecha_inicio)} al ${formatear(choque.fecha_fin)}`);
  }
  const { dias } = plantillas.leerContenido(plan.id);
  if (!dias.some((d) => !d.es_descanso)) throw httpError(400, 'El plan necesita al menos un día de entrenamiento');
  plantillas.activar(plan.id, fechaInicio, fechaFin);
  notificar.planAsignado(alumno.id, plan.nombre, formatear(fechaInicio), fechaInicio > hoy());
}

function finalizar(usuarioId, planId) {
  const { plan, alumno } = planMio(usuarioId, planId);
  if (situacionDe(plan) !== 'en_curso') throw httpError(409, 'Solo se puede finalizar un plan que está en curso');
  plantillas.finalizar(plan.id, hoy());
  notificar.planTerminado(alumno.id, plan.nombre, 'finalizado');
}

// Descartar un borrador o cancelar un plan activo (queda guardado como 'cancelado')
function cancelar(usuarioId, planId) {
  const { plan, alumno } = planMio(usuarioId, planId);
  const antes = situacionDe(plan);
  if (!['borrador', 'programado', 'en_curso'].includes(antes)) throw httpError(409, 'Ese plan ya terminó');
  plantillas.cambiarEstado(plan.id, 'cancelado');
  if (antes !== 'borrador') notificar.planTerminado(alumno.id, plan.nombre, 'cancelado');
}

module.exports = { situacionDe, delAlumno, crearParaAlumno, obtener, guardar, activar, finalizar, cancelar };
