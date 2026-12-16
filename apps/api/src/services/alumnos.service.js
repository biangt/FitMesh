/** @fileoverview Capa "service": reglas de negocio sobre los alumnos. */

const notificar = require('./notificaciones.service');
const httpError = require('../utils/httpError');
const alumnos = require('../models/alumnos.model');
const membresias = require('../models/membresias.model');
const seguimiento = require('../models/seguimiento.model');
const plantillas = require('../models/plantillas.model');
const { situacionDe } = require('./planes.service');
const { hoy, semanaDelPlan, edadDe } = require('../utils/fechas');
const { progresoDe } = require('../utils/progreso');

/**
 * El profesor tiene que tener membresía ACTIVA (se lee de la base, no del token)
 * @param {number} usuarioId - Id del usuario logueado (viene del token).
 * @returns {Promise<number>} Id de su agrupación.
 * @throws {Error} 403 si no tiene membresía activa.
 */
async function agrupacionDe(usuarioId) {
  const m = await membresias.buscarVigentePorUsuario(usuarioId);
  if (!m || m.estado !== 'activa') throw httpError(403, 'Primero tenés que ser parte de una agrupación');
  return m.agrupacionId;
}

/** Adapta una fila de alumno a los nombres que usa el front. */
const formato = (f) => ({
  id: f.id, nombre: f.nombre, email: f.email,
  entrenadorId: f.entrenador_id, entrenadorNombre: f.entrenador_nombre || null,
  cuotaEstado: f.cuota_estado, cuotaVenceEl: f.cuota_vence_el,
  archivadoEn: f.archivado_en ? f.archivado_en.slice(0, 10) : null,
});

/**
 * @param {number} usuarioId - Id del usuario logueado (viene del token).
 * @param {'mios'|'sin-asignar'|'archivados'} [vista]
 * @returns {Promise<object[]>}
 */
async function listar(usuarioId, vista) {
  const agrupacionId = await agrupacionDe(usuarioId);
  const filas = vista === 'sin-asignar' ? await alumnos.listarSinAsignar(agrupacionId)
    : vista === 'archivados' ? await alumnos.listarArchivados(agrupacionId)
    : await alumnos.listarDeEntrenador(agrupacionId, usuarioId);
  const lista = filas.map(formato);
  if (vista !== 'sin-asignar' && vista !== 'archivados') for (const a of lista) a.plan = await resumenPlan(a.id);
  return lista;
}

/**
 * El plan que le corresponde hoy al alumno (en curso, o el próximo programado), en una línea
 * @param {number} alumnoId
 * @returns {Promise<?object>}
 */
async function resumenPlan(alumnoId) {
  const h = hoy();
  const planes = (await plantillas.listarPlanesDeAlumno(alumnoId)).filter((p) => p.estado === 'activo');
  const p = planes.find((x) => situacionDe(x) === 'en_curso') || planes.filter((x) => situacionDe(x) === 'programado').pop();
  if (!p) return null;
  const enCurso = situacionDe(p) === 'en_curso';
  return { nombre: p.nombre, situacion: enCurso ? 'en_curso' : 'programado', semana: enCurso ? semanaDelPlan(p.fecha_inicio, h) : null, fechaInicio: p.fecha_inicio, progreso: enCurso ? progresoDe(await seguimiento.progresoDePlan(p.id)) : null };
}

/**
 * El profe toma un alumno sin asignar.
 * @param {number} usuarioId - Id del usuario logueado (viene del token).
 * @param {number} alumnoId
 * @throws {Error} 404 o 409.
 */
async function asignarme(usuarioId, alumnoId) {
  const a = await alumnos.buscar(alumnoId, await agrupacionDe(usuarioId));
  if (!a) throw httpError(404, 'Alumno no encontrado');
  if (a.archivado_en) throw httpError(409, 'Ese alumno está archivado: desarchivalo primero');
  if (a.entrenador_id) throw httpError(409, 'Ese alumno ya tiene un profesor asignado');
  await alumnos.cambiarEntrenador(alumnoId, usuarioId);
  await notificar.alumnoAsignado(a.id, usuarioId);
}

/**
 * El profesor deja al alumno: vuelve al panel general
 * @param {number} usuarioId - Id del usuario logueado (viene del token).
 * @param {number} alumnoId
 */
async function soltar(usuarioId, alumnoId) {
  const a = await alumnos.buscar(alumnoId, await agrupacionDe(usuarioId));
  if (!a || a.entrenador_id !== usuarioId) throw httpError(404, 'Ese alumno no es tuyo');
  await alumnos.cambiarEntrenador(alumnoId, null);
  await notificar.alumnoDesvinculado(a.id, usuarioId);
}

/**
 * Archivar: el alumno deja de verse en las pantallas principales y no ocupa cupo, pero no se borra nada.
 * Puede archivarlo su profe, cualquier profe si está sin asignar, o la persona dueña.
 * @param {number} usuarioId - Id del usuario logueado (viene del token).
 * @param {number} alumnoId
 */
async function archivar(usuarioId, alumnoId) {
  const m = await membresias.buscarVigentePorUsuario(usuarioId);
  if (!m || m.estado !== 'activa') throw httpError(403, 'Primero tenés que ser parte de una agrupación');
  const a = await alumnos.buscar(alumnoId, m.agrupacionId);
  if (!a) throw httpError(404, 'Alumno no encontrado');
  if (a.archivado_en) throw httpError(409, 'Ese alumno ya está archivado');
  if (a.entrenador_id && a.entrenador_id !== usuarioId && !m.esDueno) {
    throw httpError(403, 'Solo su profe o la persona dueña de la agrupación pueden archivar a este alumno');
  }
  await alumnos.archivar(alumnoId, usuarioId);
}

/**
 * Desarchivar: vuelve a la pantalla principal con el mismo profe de antes. Necesita un cupo libre.
 * @param {number} usuarioId - Id del usuario logueado (viene del token).
 * @param {number} alumnoId
 * @throws {Error} 409 si no hay cupo libre.
 */
async function desarchivar(usuarioId, alumnoId) {
  const agrupacionId = await agrupacionDe(usuarioId);
  const a = await alumnos.buscar(alumnoId, agrupacionId);
  if (!a) throw httpError(404, 'Alumno no encontrado');
  if (!a.archivado_en) throw httpError(409, 'Ese alumno no está archivado');
  const limite = await membresias.limiteDeAlumnos(agrupacionId);
  if ((await membresias.contarAlumnosActivos(agrupacionId)) >= limite) {
    throw httpError(409, `La agrupación alcanzó su límite de ${limite} alumnos: no hay cupo para desarchivarlo`);
  }
  await alumnos.desarchivar(alumnoId);
}

/**
 * La cuota la marca a mano el profesor asignado
 * @param {number} usuarioId - Id del usuario logueado (viene del token).
 * @param {number} alumnoId
 * @param {'al_dia'|'vencida'} estado
 */
async function marcarCuota(usuarioId, alumnoId, estado) {
  if (!['al_dia', 'vencida'].includes(estado)) throw httpError(400, 'Estado de cuota inválido');
  const a = await alumnos.buscar(alumnoId, await agrupacionDe(usuarioId));
  if (!a || a.entrenador_id !== usuarioId) throw httpError(404, 'Ese alumno no es tuyo');
  if (estado === 'vencida' && a.cuota_estado !== 'vencida') await notificar.cuotaVencida(a.id);
  await alumnos.marcarCuota(alumnoId, estado);
}

/**
 * Promedio de peso por mes (YYYY-MM), del más viejo al más nuevo. Así el profe ve la tendencia sin ruido diario.
 * @param {object[]} registros - Registros de medidas.
 * @returns {Array<{mes: string, kg: number, registros: number}>}
 */
function pesosPorMes(registros) {
  const meses = new Map();
  for (const r of registros) {
    if (r.peso_kg === null) continue;
    const mes = r.fecha.slice(0, 7);
    const m = meses.get(mes) || { mes, suma: 0, registros: 0 };
    m.suma += r.peso_kg;
    m.registros += 1;
    meses.set(mes, m);
  }
  return [...meses.values()]
    .map((m) => ({ mes: m.mes, kg: Math.round((m.suma / m.registros) * 10) / 10, registros: m.registros }))
    .sort((x, y) => x.mes.localeCompare(y.mes));
}

/**
 * Ficha del alumno: solo para su profesor asignado (incluye datos de salud, que no ve nadie más)
 * @param {number} usuarioId - Id del usuario logueado (viene del token).
 * @param {number} alumnoId
 * @returns {Promise<object>}
 */
async function ficha(usuarioId, alumnoId) {
  const agrupacionId = await agrupacionDe(usuarioId);
  const a = await alumnos.datosFicha(alumnoId, agrupacionId);
  if (!a || a.entrenador_id !== usuarioId) throw httpError(404, 'Ese alumno no es tuyo');
  const registros = await seguimiento.listarMedidas(a.id);
  const ultimoPeso = registros.find((r) => r.peso_kg !== null);
  const ultimoComentario = registros.find((r) => r.comentario_salud);
  return {
    alumno: {
      id: a.id, nombre: a.nombre, email: a.email, desde: (a.desde || '').slice(0, 10), alturaCm: a.altura_cm,
      fechaNac: a.fecha_nac, edad: a.fecha_nac ? edadDe(a.fecha_nac) : null,
      alimentacion: a.alimentacion || '', patologias: a.patologias || '',
      cuotaEstado: a.cuota_estado, cuotaVenceEl: a.cuota_vence_el,
    },
    plan: await resumenPlan(a.id),
    ultimoPeso: ultimoPeso ? { fecha: ultimoPeso.fecha, kg: ultimoPeso.peso_kg } : null,
    comentarioSalud: ultimoComentario ? { fecha: ultimoComentario.fecha, texto: ultimoComentario.comentario_salud } : null,
    pesosMensuales: pesosPorMes(registros),
    sesiones: (await seguimiento.historial(a.id)).map((r) => ({
      id: r.id, fecha: r.fecha, estado: r.estado, comentario: r.comentario || '', semana: r.semana, dia: r.dia, titulo: r.titulo || '', plan: r.plan,
    })),
  };
}

/**
 * Lo que completaron y comentaron los alumnos de este profesor
 * @param {number} usuarioId - Id del usuario logueado (viene del token).
 * @param {boolean} soloConComentario
 * @returns {Promise<object[]>}
 */
async function seguimientoGeneral(usuarioId, soloConComentario) {
  await agrupacionDe(usuarioId);
  return (await alumnos.seguimientoDe(usuarioId, soloConComentario)).map((r) => ({
    id: r.id, fecha: r.fecha, estado: r.estado, comentario: r.comentario || '', semana: r.semana, dia: r.dia,
    titulo: r.titulo || '', plan: r.plan, alumnoId: r.alumno_id, alumno: r.alumno,
  }));
}

module.exports = { listar, ficha, seguimientoGeneral, asignarme, soltar, marcarCuota, archivar, desarchivar };
