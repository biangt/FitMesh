/** @fileoverview Textos legibles para mostrar bloques y fechas. */

/**
 * 6 × 400 m · pausa 90 s · ritmo 5K
 * @param {object} b - Bloque de ejercicio.
 * @returns {string}
 */
export function medidaDeBloque(b) {
  const partes = [];
  if (b.series && b.cantidad) partes.push(`${b.series} × ${b.cantidad} ${b.unidad || ''}`.trim());
  else if (b.cantidad) partes.push(`${b.cantidad} ${b.unidad || ''}`.trim());
  else if (b.series) partes.push(`${b.series} series`);
  if (b.descansoSeg) partes.push(`pausa ${b.descansoSeg} s`);
  if (b.intensidad) partes.push(b.intensidad);
  return partes.join(' · ');
}

/**
 * 2026-11-30 -> 30/11/2026
 * @param {?string} f
 * @returns {string}
 */
export function fechaCorta(f) {
  return f ? f.split('-').reverse().join('/') : '';
}

/** Nombres de los meses. */
const MESES = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
/**
 * 2026-11-30 -> "Noviembre 2026"
 * @param {string} f
 * @returns {string}
 */
export function mesYAnio(f) {
  const [a, m] = f.split('-');
  return `${MESES[Number(m) - 1]} ${a}`;
}

/**
 * 1234.5 -> "USD 1.234,50" (sin decimales si es entero)
 * @param {number} n
 * @returns {string}
 */
export function usd(n) {
  const entero = Number.isInteger(n);
  return 'USD ' + n.toLocaleString('es-AR', { minimumFractionDigits: entero ? 0 : 2, maximumFractionDigits: 2 });
}

/**
 * Días desde hoy hasta una fecha AAAA-MM-DD (negativo si ya pasó)
 * @param {string} f
 * @returns {number}
 */
export function diasHasta(f) {
  const hoy = new Date();
  const [a, m, d] = f.split('-').map(Number);
  const ms = Date.UTC(a, m - 1, d) - Date.UTC(hoy.getFullYear(), hoy.getMonth(), hoy.getDate());
  return Math.round(ms / 86400000);
}
