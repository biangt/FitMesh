// Capa "service": lo que ve y hace el alumno con su plan.
const httpError = require('../utils/httpError');
const seg = require('../models/seguimiento.model');
const plantillas = require('../models/plantillas.model');
const membresias = require('../models/membresias.model');
const { progresoDe } = require('../utils/progreso');
const { hoy, semanaDelPlan, esFecha, edadDe } = require('../utils/fechas');

// El alumno tiene que tener membresía ACTIVA (se lee de la base, no del token)
function alumnoId(usuarioId) {
  const m = membresias.buscarVigentePorUsuario(usuarioId);
  if (!m || m.estado !== 'activa') throw httpError(403, 'Todavía no sos parte de una agrupación');
  return usuarioId;
}

// El plan que le corresponde hoy: el que está en curso; si no, el próximo programado
function miPlan(usuarioId) {
  const id = alumnoId(usuarioId);
  const h = hoy();
  const asignados = seg.planesAsignados(id);
  const plan = asignados.find((p) => p.fecha_inicio <= h && p.fecha_fin >= h) || asignados.find((p) => p.fecha_inicio > h);
  if (!plan) return { plan: null };

  const enCurso = plan.fecha_inicio <= h;
  const { dias, bloques } = plantillas.leerContenido(plan.id);
  const estados = new Map(seg.seguimientoDelPlan(plan.id).map((r) => [r.sesion_id, r]));
  const semanas = [1, 2, 3, 4].map((n) => ({
    semana: n,
    dias: dias.filter((d) => d.semana === n).map((d) => ({
      id: d.id, dia: d.dia, titulo: d.titulo || '', esDescanso: d.es_descanso === 1,
      estado: estados.get(d.id)?.estado || 'pendiente', comentario: estados.get(d.id)?.comentario || '',
      bloques: bloques.filter((b) => b.sesion_id === d.id).map((b) => ({
        ejercicio: b.ejercicio_nombre, series: b.series, cantidad: b.cantidad, unidad: b.unidad,
        descansoSeg: b.descanso_seg, intensidad: b.intensidad || '', indicaciones: b.indicaciones || '',
      })),
    })),
  }));
  return {
    plan: {
      id: plan.id, nombre: plan.nombre, indicaciones: plan.indicaciones || '',
      situacion: enCurso ? 'en_curso' : 'programado', fechaInicio: plan.fecha_inicio, fechaFin: plan.fecha_fin,
      semanaActual: enCurso ? semanaDelPlan(plan.fecha_inicio, h) : 1,
      profesor: seg.nombreProfesor(id), semanas,
      progreso: progresoDe(seg.progresoDePlan(plan.id)),
    },
  };
}

// "La hice" / "No pude": se guarda el estado y un comentario opcional para el profe
function registrar(usuarioId, sesionId, { estado, comentario }) {
  const id = alumnoId(usuarioId);
  if (!['hecha', 'omitida'].includes(estado)) throw httpError(400, 'El estado debe ser "hecha" u "omitida"');
  const sesion = seg.buscarSesion(sesionId);
  if (!sesion || sesion.alumno_id !== id) throw httpError(404, 'Sesión no encontrada');
  const h = hoy();
  if (sesion.plan_estado !== 'activo' || sesion.fecha_inicio > h || sesion.fecha_fin < h) {
    throw httpError(409, 'Ese plan no está en curso');
  }
  if (sesion.es_descanso) throw httpError(400, 'Los días de descanso no se marcan');
  comentario = String(comentario ?? '').trim().slice(0, 500) || null;
  seg.registrarSesion(sesion.id, estado, comentario, h);
}

function historial(usuarioId) {
  return seg.historial(alumnoId(usuarioId)).map((r) => ({
    id: r.id, fecha: r.fecha, estado: r.estado, comentario: r.comentario || '',
    semana: r.semana, dia: r.dia, titulo: r.titulo || '', plan: r.plan,
  }));
}

function medidas(usuarioId) {
  return {
    registros: seg.listarMedidas(alumnoId(usuarioId)).map((m) => ({
      id: m.id, fecha: m.fecha, pesoKg: m.peso_kg, comentarioSalud: m.comentario_salud || '',
    })),
  };
}

// Un registro nuevo (peso y/o comentario del día). Se acumulan para ver la evolución.
function guardarMedida(usuarioId, { pesoKg, comentarioSalud }) {
  const id = alumnoId(usuarioId);
  const peso = pesoKg === '' || pesoKg === null || pesoKg === undefined ? null : Number(String(pesoKg).replace(',', '.'));
  const comentario = String(comentarioSalud ?? '').trim().slice(0, 500) || null;
  if (peso === null && !comentario) throw httpError(400, 'Cargá el peso o un comentario');
  if (peso !== null && !(peso >= 20 && peso <= 300)) throw httpError(400, 'El peso debe estar entre 20 y 300 kg');
  seg.crearMedida(id, hoy(), peso, comentario);
}

// Perfil: datos que no cambian seguido. La edad se calcula con la fecha de nacimiento.
function perfil(usuarioId) {
  const p = seg.perfilDe(alumnoId(usuarioId));
  return {
    fechaNac: p.fecha_nac || '', edad: p.fecha_nac ? edadDe(p.fecha_nac) : null,
    alturaCm: p.altura_cm, alimentacion: p.alimentacion || '', patologias: p.patologias || '',
  };
}

function guardarPerfil(usuarioId, { fechaNac, alturaCm, alimentacion, patologias }) {
  const id = alumnoId(usuarioId);
  fechaNac = String(fechaNac ?? '').trim() || null;
  if (fechaNac) {
    if (!esFecha(fechaNac) || fechaNac > hoy()) throw httpError(400, 'La fecha de nacimiento no es válida');
    const edad = edadDe(fechaNac);
    if (edad < 10 || edad > 100) throw httpError(400, 'Revisá la fecha de nacimiento (edad entre 10 y 100 años)');
  }
  const altura = alturaCm === '' || alturaCm === null || alturaCm === undefined ? null : Number(alturaCm);
  if (altura !== null && !(Number.isInteger(altura) && altura >= 100 && altura <= 250)) {
    throw httpError(400, 'La altura debe estar entre 100 y 250 cm');
  }
  seg.guardarPerfil(id, {
    fechaNac, alturaCm: altura,
    alimentacion: String(alimentacion ?? '').trim().slice(0, 200) || null,
    patologias: String(patologias ?? '').trim().slice(0, 500) || null,
  });
}

module.exports = { miPlan, registrar, historial, medidas, guardarMedida, perfil, guardarPerfil };
