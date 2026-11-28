// Capa "service": reglas de negocio sobre los alumnos.
const httpError = require('../utils/httpError');
const alumnos = require('../models/alumnos.model');
const membresias = require('../models/membresias.model');

// El profesor tiene que tener membresía ACTIVA (se lee de la base, no del token)
function agrupacionDe(usuarioId) {
  const m = membresias.buscarVigentePorUsuario(usuarioId);
  if (!m || m.estado !== 'activa') throw httpError(403, 'Primero tenés que ser parte de una agrupación');
  return m.agrupacionId;
}

const formato = (f) => ({
  id: f.id, nombre: f.nombre, email: f.email,
  entrenadorId: f.entrenador_id, entrenadorNombre: f.entrenador_nombre || null,
  cuotaEstado: f.cuota_estado, cuotaVenceEl: f.cuota_vence_el,
});

function listar(usuarioId, vista) {
  const agrupacionId = agrupacionDe(usuarioId);
  const filas = vista === 'sin-asignar'
    ? alumnos.listarSinAsignar(agrupacionId)
    : alumnos.listarDeEntrenador(agrupacionId, usuarioId);
  return filas.map(formato);
}

function asignarme(usuarioId, alumnoId) {
  const a = alumnos.buscar(alumnoId, agrupacionDe(usuarioId));
  if (!a) throw httpError(404, 'Alumno no encontrado');
  if (a.entrenador_id) throw httpError(409, 'Ese alumno ya tiene un profesor asignado');
  alumnos.cambiarEntrenador(alumnoId, usuarioId);
}

// El profesor deja al alumno: vuelve al panel general
function soltar(usuarioId, alumnoId) {
  const a = alumnos.buscar(alumnoId, agrupacionDe(usuarioId));
  if (!a || a.entrenador_id !== usuarioId) throw httpError(404, 'Ese alumno no es tuyo');
  alumnos.cambiarEntrenador(alumnoId, null);
}

// La cuota la marca a mano el profesor asignado
function marcarCuota(usuarioId, alumnoId, estado) {
  if (!['al_dia', 'vencida'].includes(estado)) throw httpError(400, 'Estado de cuota inválido');
  const a = alumnos.buscar(alumnoId, agrupacionDe(usuarioId));
  if (!a || a.entrenador_id !== usuarioId) throw httpError(404, 'Ese alumno no es tuyo');
  alumnos.marcarCuota(alumnoId, estado);
}

module.exports = { listar, asignarme, soltar, marcarCuota };
