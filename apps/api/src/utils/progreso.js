/**
 * @fileoverview Avance de un plan: sesiones de entrenamiento hechas sobre el total (los días de descanso no cuentan).
 * Es un dato APARTE del estado del plan: el plan puede estar "en curso" con 50% completado.
 * Las sesiones omitidas no suman al porcentaje, pero se informan.
 */

/**
 * @param {{total?: number, hechas?: number, omitidas?: number}} fila
 * @returns {{total: number, hechas: number, omitidas: number, porcentaje: number}}
 */
function progresoDe(fila) {
  const total = fila?.total || 0;
  const hechas = fila?.hechas || 0;
  const omitidas = fila?.omitidas || 0;
  return { total, hechas, omitidas, porcentaje: total ? Math.round((hechas / total) * 100) : 0 };
}

module.exports = { progresoDe };
