/**
 * @fileoverview Fechas "de calendario" (AAAA-MM-DD) en la zona horaria de la app, para que "hoy" sea el de Argentina
 * y no el del servidor.
 */

/** Zona horaria de la app y milisegundos de un día. */
const ZONA = process.env.TZ_APP || 'America/Argentina/Buenos_Aires';
const MS_DIA = 24 * 60 * 60 * 1000;

/** @returns {string} Hoy en AAAA-MM-DD. */
function hoy() {
  return new Date().toLocaleDateString('en-CA', { timeZone: ZONA });
}

/**
 * Comprueba el formato AAAA-MM-DD.
 * @param {*} f
 * @returns {boolean}
 */
function esFecha(f) {
  return typeof f === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(f) && !Number.isNaN(Date.parse(f + 'T00:00:00Z'));
}

/**
 * @param {string} fecha
 * @param {number} dias
 * @returns {string}
 */
function sumarDias(fecha, dias) {
  return new Date(Date.parse(fecha + 'T00:00:00Z') + dias * MS_DIA).toISOString().slice(0, 10);
}

/**
 * 2026-12-28 -> 28/12/2026
 * @param {string} fecha
 * @returns {string}
 */
function formatear(fecha) {
  const [a, m, d] = fecha.split('-');
  return `${d}/${m}/${a}`;
}

/**
 * Semana (1 a 4) en la que está hoy un plan que empezó en fechaInicio
 * @param {string} fechaInicio
 * @param {string} [h]
 * @returns {number} De 1 a 4.
 */
function semanaDelPlan(fechaInicio, h = hoy()) {
  const dias = Math.floor((Date.parse(h + 'T00:00:00Z') - Date.parse(fechaInicio + 'T00:00:00Z')) / MS_DIA);
  return Math.min(4, Math.max(1, Math.floor(dias / 7) + 1));
}

/**
 * Edad en años cumplidos hoy. La edad nunca se guarda: se calcula con la fecha de nacimiento.
 * @param {string} fechaNac
 * @param {string} [h]
 * @returns {number}
 */
function edadDe(fechaNac, h = hoy()) {
  const [an, mn, dn] = fechaNac.split('-').map(Number);
  const [ah, mh, dh] = h.split('-').map(Number);
  return ah - an - (mh < mn || (mh === mn && dh < dn) ? 1 : 0);
}

module.exports = { hoy, esFecha, sumarDias, formatear, semanaDelPlan, edadDe };
