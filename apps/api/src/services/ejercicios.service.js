// Capa "service": reglas de la biblioteca de ejercicios.
const httpError = require('../utils/httpError');
const ejercicios = require('../models/ejercicios.model');
const membresias = require('../models/membresias.model');
const { CATEGORIAS } = require('../utils/ejerciciosBase');

async function agrupacionDe(usuarioId) {
  const m = await membresias.buscarVigentePorUsuario(usuarioId);
  if (!m || m.estado !== 'activa') throw httpError(403, 'Primero tenés que ser parte de una agrupación');
  return m.agrupacionId;
}

async function listar(usuarioId) {
  const agrupacionId = await agrupacionDe(usuarioId);
  // Si la agrupación todavía no tiene biblioteca, se le carga la inicial
  if ((await ejercicios.contar(agrupacionId)) === 0) await ejercicios.cargarBase(agrupacionId);
  return await ejercicios.listarActivos(agrupacionId);
}

async function crear(usuarioId, { nombre, categoria, descripcion }) {
  const agrupacionId = await agrupacionDe(usuarioId);
  nombre = (nombre || '').trim();
  descripcion = (descripcion || '').trim() || null;
  if (!nombre) throw httpError(400, 'El nombre es obligatorio');
  if (!CATEGORIAS.includes(categoria)) throw httpError(400, 'Categoría inválida');
  if (await ejercicios.existeNombre(agrupacionId, nombre)) {
    throw httpError(409, 'Ya existe un ejercicio con ese nombre (si estaba archivado, pedí que lo reactiven)');
  }
  return await ejercicios.crear(agrupacionId, { nombre, categoria, descripcion });
}

async function archivar(usuarioId, id) {
  if (!await ejercicios.archivar(id, await agrupacionDe(usuarioId))) throw httpError(404, 'Ejercicio no encontrado');
}

module.exports = { listar, crear, archivar };
