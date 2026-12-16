/**
 * @fileoverview Reglas de contraseña (se validan en la API y se muestran en el formulario del front):
 * 8 o más caracteres, con mayúscula, minúscula, número y un carácter especial.
 */

/** @type {Array<{id: string, texto: string, ok: function(string): boolean}>} */
const REGLAS = [
  { id: 'largo', texto: 'Al menos 8 caracteres', ok: (p) => p.length >= 8 },
  { id: 'mayuscula', texto: 'Una letra mayúscula', ok: (p) => /\p{Lu}/u.test(p) },
  { id: 'minuscula', texto: 'Una letra minúscula', ok: (p) => /\p{Ll}/u.test(p) },
  { id: 'numero', texto: 'Un número', ok: (p) => /\d/.test(p) },
  { id: 'especial', texto: 'Un carácter especial (por ejemplo ! ? @ # $ %)', ok: (p) => /[^\p{L}\d\s]/u.test(p) },
];

/**
 * Devuelve null si la contraseña cumple todo, o un texto que explica qué falta.
 * @param {string} password
 * @returns {?string}
 */
function errorDePassword(password) {
  const p = String(password ?? '');
  if (p.length > 72) return 'La contraseña no puede tener más de 72 caracteres';
  const faltan = REGLAS.filter((r) => !r.ok(p));
  if (faltan.length === 0) return null;
  return `La contraseña debe tener: ${faltan.map((r) => r.texto.replace(/ \(.*\)/, '').toLowerCase()).join(', ')}`;
}

module.exports = { errorDePassword, REGLAS };
