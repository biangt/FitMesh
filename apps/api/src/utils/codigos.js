/** @fileoverview Generación y normalización de códigos de invitación y de dueño. */

const crypto = require('crypto');

/** Sin 0/O/1/I para que no se confundan al dictarlos o copiarlos */
const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Genera un código legible tipo "K7M2-QP4X"
 * @returns {string}
 */
function generarCodigo() {
  let codigo = '';
  for (let i = 0; i < 8; i++) {
    codigo += ALFABETO[crypto.randomInt(ALFABETO.length)];
    if (i === 3) codigo += '-';
  }
  return codigo;
}

/**
 * Deja el código tal como se guarda: mayúsculas, sin espacios y con guion en el medio.
 * Así "k7m2qp4x", " K7M2-QP4X " y "K7M2-QP4X" valen lo mismo.
 * @param {string} texto
 * @returns {string}
 */
function normalizarCodigo(texto) {
  const limpio = String(texto || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return limpio.length === 8 ? limpio.slice(0, 4) + '-' + limpio.slice(4) : limpio;
}

module.exports = { generarCodigo, normalizarCodigo };
