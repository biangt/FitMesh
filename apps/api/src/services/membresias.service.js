/** @fileoverview Capa "service": reglas de negocio de las solicitudes de ingreso. */

const httpError = require('../utils/httpError');
const membresias = require('../models/membresias.model');
const agrupaciones = require('../models/agrupaciones.model');
const { estadoEfectivo } = require('./agrupaciones.service');
const notificar = require('./notificaciones.service');
const usuarios = require('../models/usuarios.model');
const { normalizarCodigo } = require('../utils/codigos');

/**
 * Pedir ingreso con el código de invitación de la agrupación
 * @param {{id: number, rol: string}} usuario - Datos del token.
 * @param {string} codigo
 * @returns {Promise<object>} La membresía pendiente.
 * @throws {Error} 400, 403, 404 o 409.
 */
async function solicitar(usuario, codigo) {
  const limpio = String(codigo || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!limpio) throw httpError(400, 'Ingresá el código de la agrupación');
  if (await membresias.buscarVigentePorUsuario(usuario.id)) {
    throw httpError(409, 'Ya tenés una agrupación o una solicitud pendiente');
  }
  const agrupacion = await agrupaciones.buscarPorCodigoInvitacion(limpio);
  if (!agrupacion) {
    // Si pegó un código de dueño donde va el de invitación, le explicamos qué hacer
    if (await agrupaciones.buscarPorCodigoDueno(normalizarCodigo(codigo))) {
      throw httpError(400, 'Ese es un código de dueño, no de invitación. Usá la opción "Tengo un código de dueño".');
    }
    throw httpError(404, 'El código no corresponde a ninguna agrupación');
  }
  if (estadoEfectivo(agrupacion) === 'suspendida') {
    throw httpError(403, 'Esa agrupación está suspendida por ahora');
  }
  try {
    await membresias.crearPendiente(usuario.id, agrupacion.id);
  } catch (e) {
    if (e.code === '23505') throw httpError(409, 'Ya tenés una solicitud en curso');
    throw e;
  }
  await notificar.nuevaSolicitud(usuario, agrupacion.id);
  return await membresias.buscarVigentePorUsuario(usuario.id);
}

/**
 * Cancela la solicitud pendiente.
 * @param {number} usuarioId - Id del usuario logueado (viene del token).
 */
async function cancelar(usuarioId) {
  if (!await membresias.cancelarPendiente(usuarioId)) {
    // La solicitud ya no está pendiente: casi seguro la resolvió el dueño mientras la pantalla seguía abierta
    throw httpError(409, 'Tu solicitud ya fue resuelta, no se puede cancelar. Actualizamos tu pantalla.', { codigo: 'SOLICITUD_RESUELTA' });
  }
}

/**
 * Una persona que ya tiene cuenta de profesor usa el código de dueño que le dio el superadmin.
 * Tiene que coincidir el código Y el email con el que se dio de alta la agrupación.
 * @param {number} usuarioId - Id del usuario logueado (viene del token).
 * @param {string} codigo
 */
async function reclamarDueno(usuarioId, codigo) {
  const usuario = await usuarios.buscarPorId(usuarioId);
  if (usuario.rol !== 'entrenador') throw httpError(400, 'El código de dueño solo sirve para cuentas de profesor');
  const vigente = await membresias.buscarVigentePorUsuario(usuarioId);
  if (vigente && vigente.estado === 'activa') throw httpError(409, 'Ya sos parte de una agrupación');
  const limpio = normalizarCodigo(codigo);
  if (!limpio) throw httpError(400, 'Ingresá el código de dueño');
  const agrupacion = await agrupaciones.buscarPorCodigoDueno(limpio);
  // Mismo mensaje si el código no existe o el email no coincide: no damos pistas.
  if (!agrupacion || (agrupacion.dueno_email || '').toLowerCase() !== usuario.email.toLowerCase()) {
    throw httpError(400, 'El código de dueño no es válido para este email');
  }
  if (!await membresias.reclamarComoDueno(usuarioId, agrupacion.id)) throw httpError(409, 'Ese código de dueño ya fue utilizado');
}

/**
 * Solo la persona dueña (con membresía activa, leída de la base y no del token) gestiona solicitudes
 * @param {number} usuarioId - Id del usuario logueado (viene del token).
 * @returns {Promise<object>} Su membresía.
 * @throws {Error} 403
 */
async function exigirDueno(usuarioId) {
  const m = await membresias.buscarVigentePorUsuario(usuarioId);
  if (!m || m.estado !== 'activa' || !m.esDueno) {
    throw httpError(403, 'Solo la persona dueña de la agrupación puede gestionar solicitudes');
  }
  return m;
}

/**
 * Solicitudes de la agrupación (solo la persona dueña).
 * @param {number} usuarioId - Id del usuario logueado (viene del token).
 * @returns {Promise<object[]>}
 */
async function listarPendientes(usuarioId) {
  const m = await exigirDueno(usuarioId);
  return (await membresias.listarPendientes(m.agrupacionId)).map((f) => ({
    id: f.id, nombre: f.nombre, email: f.email, rol: f.rol, solicitadaEn: f.solicitada_en,
  }));
}

/**
 * Aprueba o rechaza una solicitud, controlando el cupo de alumnos.
 * @param {number} usuarioId - Id del usuario logueado (viene del token).
 * @param {number} solicitudId
 * @param {'aprobar'|'rechazar'} accion
 * @param {{asignarmela?: boolean}} [opciones]
 */
async function resolver(usuarioId, solicitudId, accion, { asignarmela } = {}) {
  const duenio = await exigirDueno(usuarioId);
  const solicitud = await membresias.buscarPorId(solicitudId);
  if (!solicitud || solicitud.agrupacion_id !== duenio.agrupacionId) throw httpError(404, 'Solicitud no encontrada');
  if (solicitud.estado !== 'pendiente') throw httpError(409, 'Esa solicitud ya fue resuelta');

  if (accion === 'rechazar') {
    await membresias.rechazar(solicitud.id, usuarioId);
    await notificar.solicitudResuelta(solicitud.usuario_id, solicitud.agrupacion_id, false);
    return;
  }

  const agrupacion = await agrupaciones.buscarPorId(duenio.agrupacionId);
  if (estadoEfectivo(agrupacion) === 'suspendida') throw httpError(403, 'La agrupación está suspendida');
  const esAlumno = solicitud.usuario_rol === 'atleta';
  if (esAlumno) {
    const limite = await membresias.limiteDeAlumnos(agrupacion.id);
    if ((await membresias.contarAlumnosActivos(agrupacion.id)) >= limite) {
      throw httpError(409, `La agrupación alcanzó su límite de ${limite} alumnos`);
    }
  }
  const ok = await membresias.aprobar(solicitud.id, usuarioId, {
    usuarioId: solicitud.usuario_id,
    esAlumno,
    entrenadorId: esAlumno && asignarmela ? usuarioId : null,
  });
  if (!ok) throw httpError(409, 'Esa solicitud ya fue resuelta');
  await notificar.solicitudResuelta(solicitud.usuario_id, solicitud.agrupacion_id, true);
  if (esAlumno && asignarmela) await notificar.alumnoAsignado(solicitud.usuario_id, usuarioId);
}

/**
 * Datos de la agrupación para el profesor: el código con el que se suman alumnos y profes,
 * y cuántas personas hay hoy. Se lee la membresía de la base (no del token).
 * @param {number} usuarioId - Id del usuario logueado (viene del token).
 * @returns {Promise<object>}
 */
async function resumenDeMiAgrupacion(usuarioId) {
  const m = await membresias.buscarVigentePorUsuario(usuarioId);
  if (!m || m.estado !== 'activa') {
    throw httpError(403, 'Todavía no sos parte de una agrupación');
  }
  const fila = await agrupaciones.buscarPorId(m.agrupacionId);
  return {
    nombre: fila.nombre,
    codigoInvitacion: fila.codigo_invitacion,
    profesores: await membresias.contarProfesoresActivos(m.agrupacionId),
    alumnos: await membresias.contarAlumnosActivos(m.agrupacionId),
    esDueno: m.esDueno,
  };
}

/**
 * Un alumno o un profesor deja la agrupación por su cuenta. La persona dueña no puede:
 * primero tiene que traspasar la titularidad a otro profesor (si no, la agrupación quedaría sin quien apruebe solicitudes).
 * @param {{id: number}} usuario
 */
async function salir(usuario) {
  const m = await membresias.buscarVigentePorUsuario(usuario.id); // se lee de la base, no del token
  if (!m || m.estado !== 'activa') throw httpError(409, 'No sos parte de ninguna agrupación');
  if (m.esDueno) {
    throw httpError(403, 'La persona dueña no puede dejar la agrupación. Primero hay que traspasar la titularidad a otro profesor.');
  }
  const persona = await usuarios.buscarPorId(usuario.id); // el token no trae el nombre: lo leemos de la base
  const sinProfe = await membresias.darDeBaja(persona.id, m.agrupacionId, persona.rol);
  if (!sinProfe) throw httpError(409, 'Tu membresía ya no estaba activa. Actualizamos tu pantalla.');
  for (const alumnoId of sinProfe) await notificar.alumnoDesvinculado(alumnoId, persona.id);
  await notificar.miembroSeFue(persona, m.agrupacionId);
}

/**
 * Panel de profesores: lo ven todos los profes de la agrupación (membresía activa leída de la base, no del token)
 * @param {number} usuarioId - Id del usuario logueado (viene del token).
 * @returns {Promise<object[]>}
 */
async function listarProfesores(usuarioId) {
  const m = await membresias.buscarVigentePorUsuario(usuarioId);
  if (!m || m.estado !== 'activa') throw httpError(403, 'Todavía no sos parte de una agrupación');
  return (await membresias.listarProfesores(m.agrupacionId)).map((f) => ({
    id: f.id, nombre: f.nombre, esDueno: f.es_dueno === 1, alumnos: f.alumnos, soyYo: f.id === usuarioId,
  }));
}

module.exports = { solicitar, cancelar, reclamarDueno, listarPendientes, resolver, resumenDeMiAgrupacion, salir, listarProfesores };
