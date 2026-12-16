/**
 * @fileoverview Capa "service": revisión diaria que manda los avisos que no dependen de una acción de nadie.
 * Se ejecuta sola al iniciar la API y cada pocas horas. Cada aviso se manda UNA sola vez (tabla avisos_enviados).
 */

const avisos = require('../models/avisos.model');
const notificar = require('./notificaciones.service');
const { estadoEfectivo } = require('../utils/estadoAgrupacion');
const { hoy, sumarDias } = require('../utils/fechas');

/** Milisegundos de un día. */
const MS_DIA = 24 * 60 * 60 * 1000;
/** Días entre dos fechas AAAA-MM-DD. */
const diasEntre = (desde, hasta) => Math.round((Date.parse(hasta + 'T00:00:00Z') - Date.parse(desde + 'T00:00:00Z')) / MS_DIA);

/**
 * Revisa vencimientos, planes por terminar y cupos, y manda los avisos que falten.
 * @param {string} [h] - Fecha de hoy.
 * @returns {Promise<object>} Cuántos avisos se mandaron de cada tipo.
 */
async function revisar(h = hoy()) {
  const resumen = { vencimiento: 0, gracia: 0, suspendidaPorVencimiento: 0, planPorTerminar: 0, cupo: 0 };

  // 1) Vencimiento de la agrupación: a 7 días, a 1 día, en gracia y suspendida por no renovar
  for (const a of await avisos.agrupacionesConVencimiento()) {
    if (a.estado === 'suspendida') continue;
    const faltan = diasEntre(h, a.vence_el);
    const efectivo = estadoEfectivo(a, h);
    if (faltan >= 0 && faltan <= 7 && await avisos.reservar(`venc7:${a.id}:${a.vence_el}`)) { await notificar.vencimientoProximo(a.id, faltan); resumen.vencimiento++; }
    if (faltan >= 0 && faltan <= 1 && await avisos.reservar(`venc1:${a.id}:${a.vence_el}`)) { await notificar.vencimientoProximo(a.id, faltan); resumen.vencimiento++; }
    if (efectivo === 'en_gracia' && await avisos.reservar(`gracia:${a.id}:${a.vence_el}`)) { await notificar.enGracia(a.id, sumarDias(a.vence_el, a.dias_gracia)); resumen.gracia++; }
    if (efectivo === 'suspendida' && await avisos.reservar(`vencida:${a.id}:${a.vence_el}`)) { await notificar.estadoAgrupacion(a.id, 'suspendida_vencimiento'); resumen.suspendidaPorVencimiento++; }
  }

  // 2) Plan por terminar (en los próximos 7 días): al alumno y a su profesor
  for (const p of await avisos.planesPorTerminar(h, sumarDias(h, 7))) {
    if (await avisos.reservar(`plan_fin:${p.id}:${p.fecha_fin}`)) { await notificar.planPorTerminar(p, diasEntre(h, p.fecha_fin)); resumen.planPorTerminar++; }
  }

  // 3) Cupo de alumnos alcanzado (una vez por cada límite: si amplían el cupo y se llena de nuevo, avisa otra vez)
  for (const a of await avisos.ocupacionDeCupos()) {
    if (estadoEfectivo(a, h) === 'suspendida') continue;
    if (a.alumnos >= a.limite && await avisos.reservar(`cupo:${a.id}:${a.limite}`)) { await notificar.cupoAlcanzado(a.id, a.alumnos, a.limite); resumen.cupo++; }
  }
  return resumen;
}

/** Programa la revisión: 15 segundos después de arrancar y luego cada 6 horas */
async function iniciarTareas() {
  /** Revisa los avisos e informa el resultado sin cortar el servidor si falla. */
  const correr = async () => { try { const r = await revisar(); if (Object.values(r).some(Boolean)) console.log('[avisos]', r); } catch (e) { console.error('[avisos]', e.message); } };
  setTimeout(correr, 15 * 1000).unref();
  setInterval(correr, 6 * 60 * 60 * 1000).unref();
}

module.exports = { revisar, iniciarTareas };
