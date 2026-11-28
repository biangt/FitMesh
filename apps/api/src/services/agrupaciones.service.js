// Capa "service": reglas de negocio de las agrupaciones.
const agrupaciones = require('../models/agrupaciones.model');
const planes = require('../models/planesSuscripcion.model');
const { generarCodigo } = require('../utils/codigos');
const httpError = require('../utils/httpError');

const MS_POR_DIA = 24 * 60 * 60 * 1000;

function hoyISO() {
  return new Date().toISOString().slice(0, 10);
}

// ¿Es una fecha real con formato AAAA-MM-DD? ("2027-02-30" no lo es)
function esFechaValida(texto) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto || '')) return false;
  const fecha = new Date(texto + 'T00:00:00Z');
  return !Number.isNaN(fecha.getTime()) && fecha.toISOString().slice(0, 10) === texto;
}

// Genera un código que no exista todavía en ninguna agrupación
function codigoNuevo() {
  for (let intento = 0; intento < 10; intento++) {
    const codigo = generarCodigo();
    if (!agrupaciones.existeCodigo(codigo)) return codigo;
  }
  throw httpError(500, 'No se pudo generar un código único, probá de nuevo');
}

// Estado que realmente aplica HOY:
//  - "suspendida" manual del superadmin: se respeta siempre.
//  - Pasó el vencimiento: durante los días de gracia queda "en_gracia" (funciona con aviso);
//    pasada la gracia queda "suspendida".
function estadoEfectivo(agrupacion, hoy = hoyISO()) {
  if (agrupacion.estado === 'suspendida') return 'suspendida';
  if (agrupacion.vence_el && hoy > agrupacion.vence_el) {
    const finGracia = new Date(
      new Date(agrupacion.vence_el + 'T00:00:00Z').getTime() + agrupacion.dias_gracia * MS_POR_DIA
    )
      .toISOString()
      .slice(0, 10);
    return hoy <= finGracia ? 'en_gracia' : 'suspendida';
  }
  return agrupacion.estado;
}

// El superadmin da de alta una agrupación para un cliente que todavía no se registró.
// Devuelve los dos códigos: el de invitación (para alumnos y profes) y el de dueño (de un solo uso).
function crear({ nombre, localidad, duenoEmail, planId, venceEl }, superadminId) {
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
  if (venceEl < hoyISO()) {
    throw httpError(400, 'La fecha de vencimiento no puede ser anterior a hoy');
  }

  const plan = planes.buscarPorId(planId);
  if (!plan || !plan.activo) throw httpError(400, 'El plan elegido no existe o no está activo');

  if (agrupaciones.existePorNombreYLocalidad(nombre, localidad)) {
    throw httpError(409, 'Ya existe una agrupación con ese nombre en esa localidad');
  }

  const id = agrupaciones.crearConAlta(
    {
      nombre,
      localidad,
      duenoEmail,
      planId: plan.id,
      venceEl,
      codigoInvitacion: codigoNuevo(),
      codigoDueno: codigoNuevo(),
    },
    superadminId
  );

  const fila = agrupaciones.buscarPorId(id);
  return {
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
}

function listar() {
  return agrupaciones.listarParaSuperadmin().map((fila) => ({
    id: fila.id,
    nombre: fila.nombre,
    localidad: fila.localidad,
    dueno: fila.dueno_nombre || null, // null = todavía nadie canjeó el código de dueño
    duenoEmail: fila.dueno_email,
    plan: { id: fila.plan_id, nombre: fila.plan_nombre, maxAlumnos: fila.max_alumnos },
    cuposExtra: fila.cupos_extra,
    limiteEfectivo: fila.max_alumnos + fila.cupos_extra,
    alumnosActivos: fila.alumnos_activos,
    estado: estadoEfectivo(fila),
    venceEl: fila.vence_el,
  }));
}

module.exports = { crear, listar, estadoEfectivo };
