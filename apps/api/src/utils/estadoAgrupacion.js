/**
 * @fileoverview Estado que realmente aplica HOY a una agrupación (sin tocar la base).
 *  - "suspendida" manual del superadmin: se respeta siempre.
 *  - Pasó el vencimiento: durante los días de gracia queda "en_gracia" (funciona con aviso);
 *    pasada la gracia queda "suspendida".
 */

const { hoy, sumarDias } = require('./fechas');

/**
 * Último día con acceso después del vencimiento (vence_el + días de gracia)
 * @param {{vence_el: ?string, dias_gracia: number}} agrupacion
 * @returns {?string}
 */
function finDeGracia(agrupacion) {
  return agrupacion.vence_el ? sumarDias(agrupacion.vence_el, agrupacion.dias_gracia) : null;
}

/**
 * @param {{estado: string, vence_el: ?string, dias_gracia: number}} agrupacion
 * @param {string} [h] - Fecha de hoy.
 * @returns {'activa'|'en_gracia'|'suspendida'}
 */
function estadoEfectivo(agrupacion, h = hoy()) {
  if (agrupacion.estado === 'suspendida') return 'suspendida';
  if (agrupacion.vence_el && h > agrupacion.vence_el) {
    return h <= finDeGracia(agrupacion) ? 'en_gracia' : 'suspendida';
  }
  return agrupacion.estado;
}

module.exports = { estadoEfectivo, finDeGracia };
