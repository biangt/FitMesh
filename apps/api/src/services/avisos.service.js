// Capa "service": revisión diaria que manda los avisos que no dependen de una acción de nadie.
// Se ejecuta sola al iniciar la API y cada pocas horas. Cada aviso se manda UNA sola vez (tabla avisos_enviados).
const avisos = require('../models/avisos.model');
const notificar = require('./notificaciones.service');
const { estadoEfectivo } = require('../utils/estadoAgrupacion');
const { hoy, sumarDias } = require('../utils/fechas');

const MS_DIA = 24 * 60 * 60 * 1000;
const diasEntre = (desde, hasta) => Math.round((Date.parse(hasta + 'T00:00:00Z') - Date.parse(desde + 'T00:00:00Z')) / MS_DIA);

function revisar(h = hoy()) {
  const resumen = { vencimiento: 0, gracia: 0, suspendidaPorVencimiento: 0, planPorTerminar: 0, cupo: 0 };

  // 1) Vencimiento de la agrupación: a 7 días, a 1 día, en gracia y suspendida por no renovar
  for (const a of avisos.agrupacionesConVencimiento()) {
    if (a.estado === 'suspendida') continue;
    const faltan = diasEntre(h, a.vence_el);
    const efectivo = estadoEfectivo(a, h);
    if (faltan >= 0 && faltan <= 7 && avisos.reservar(`venc7:${a.id}:${a.vence_el}`)) { notificar.vencimientoProximo(a.id, faltan); resumen.vencimiento++; }
    if (faltan >= 0 && faltan <= 1 && avisos.reservar(`venc1:${a.id}:${a.vence_el}`)) { notificar.vencimientoProximo(a.id, faltan); resumen.vencimiento++; }
    if (efectivo === 'en_gracia' && avisos.reservar(`gracia:${a.id}:${a.vence_el}`)) { notificar.enGracia(a.id, sumarDias(a.vence_el, a.dias_gracia)); resumen.gracia++; }
    if (efectivo === 'suspendida' && avisos.reservar(`vencida:${a.id}:${a.vence_el}`)) { notificar.estadoAgrupacion(a.id, 'suspendida_vencimiento'); resumen.suspendidaPorVencimiento++; }
  }

  // 2) Plan por terminar (en los próximos 7 días): al alumno y a su profesor
  for (const p of avisos.planesPorTerminar(h, sumarDias(h, 7))) {
    if (avisos.reservar(`plan_fin:${p.id}:${p.fecha_fin}`)) { notificar.planPorTerminar(p, diasEntre(h, p.fecha_fin)); resumen.planPorTerminar++; }
  }

  // 3) Cupo de alumnos alcanzado (una vez por cada límite: si amplían el cupo y se llena de nuevo, avisa otra vez)
  for (const a of avisos.ocupacionDeCupos()) {
    if (estadoEfectivo(a, h) === 'suspendida') continue;
    if (a.alumnos >= a.limite && avisos.reservar(`cupo:${a.id}:${a.limite}`)) { notificar.cupoAlcanzado(a.id, a.alumnos, a.limite); resumen.cupo++; }
  }
  return resumen;
}

// Programa la revisión: 15 segundos después de arrancar y luego cada 6 horas
function iniciarTareas() {
  const correr = () => { try { const r = revisar(); if (Object.values(r).some(Boolean)) console.log('[avisos]', r); } catch (e) { console.error('[avisos]', e.message); } };
  setTimeout(correr, 15 * 1000).unref();
  setInterval(correr, 6 * 60 * 60 * 1000).unref();
}

module.exports = { revisar, iniciarTareas };
