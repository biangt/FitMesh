// Capa "service": reglas de negocio de las solicitudes de ingreso.
const httpError = require('../utils/httpError');
const membresias = require('../models/membresias.model');
const agrupaciones = require('../models/agrupaciones.model');
const { estadoEfectivo } = require('./agrupaciones.service');
const notificar = require('./notificaciones.service');

// Pedir ingreso con el código de invitación de la agrupación
async function solicitar(usuario, codigo) {
  const limpio = String(codigo || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!limpio) throw httpError(400, 'Ingresá el código de la agrupación');
  if (await membresias.buscarVigentePorUsuario(usuario.id)) {
    throw httpError(409, 'Ya tenés una agrupación o una solicitud pendiente');
  }
  const agrupacion = await agrupaciones.buscarPorCodigoInvitacion(limpio);
  if (!agrupacion) throw httpError(404, 'El código no corresponde a ninguna agrupación');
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

async function cancelar(usuarioId) {
  if (!await membresias.cancelarPendiente(usuarioId)) throw httpError(404, 'No tenés ninguna solicitud pendiente');
}

// Solo la persona dueña (con membresía activa, leída de la base y no del token) gestiona solicitudes
async function exigirDueno(usuarioId) {
  const m = await membresias.buscarVigentePorUsuario(usuarioId);
  if (!m || m.estado !== 'activa' || !m.esDueno) {
    throw httpError(403, 'Solo la persona dueña de la agrupación puede gestionar solicitudes');
  }
  return m;
}

async function listarPendientes(usuarioId) {
  const m = await exigirDueno(usuarioId);
  return (await membresias.listarPendientes(m.agrupacionId)).map((f) => ({
    id: f.id, nombre: f.nombre, email: f.email, rol: f.rol, solicitadaEn: f.solicitada_en,
  }));
}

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

module.exports = { solicitar, cancelar, listarPendientes, resolver };
