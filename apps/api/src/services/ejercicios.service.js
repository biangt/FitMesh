// Capa "service": reglas de la biblioteca de ejercicios.
const httpError = require('../utils/httpError');
const ejercicios = require('../models/ejercicios.model');
const membresias = require('../models/membresias.model');
const { CATEGORIAS } = require('../utils/ejerciciosBase');

function agrupacionDe(usuarioId) {
  const m = membresias.buscarVigentePorUsuario(usuarioId);
  if (!m || m.estado !== 'activa') throw httpError(403, 'Primero tenés que ser parte de una agrupación');
  return m.agrupacionId;
}

function listar(usuarioId) {
  const agrupacionId = agrupacionDe(usuarioId);
  // Si la agrupación todavía no tiene biblioteca, se le carga la inicial
  if (ejercicios.contar(agrupacionId) === 0) ejercicios.cargarBase(agrupacionId);
  return ejercicios.listarActivos(agrupacionId);
}

function crear(usuarioId, { nombre, categoria, descripcion }) {
  const agrupacionId = agrupacionDe(usuarioId);
  nombre = (nombre || '').trim();
  descripcion = (descripcion || '').trim() || null;
  if (!nombre) throw httpError(400, 'El nombre es obligatorio');
  if (!CATEGORIAS.includes(categoria)) throw httpError(400, 'Categoría inválida');
  if (ejercicios.existeNombre(agrupacionId, nombre)) {
    throw httpError(409, 'Ya existe un ejercicio con ese nombre (si estaba archivado, pedí que lo reactiven)');
  }
  return ejercicios.crear(agrupacionId, { nombre, categoria, descripcion });
}

function archivar(usuarioId, id) {
  if (!ejercicios.archivar(id, agrupacionDe(usuarioId))) throw httpError(404, 'Ejercicio no encontrado');
}

module.exports = { listar, crear, archivar };
