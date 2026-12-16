/** @fileoverview Mismas reglas que la API (apps/api/src/utils/password.js): la API es la que decide, esto solo guía a la persona. */

/** @type {Array<{id: string, texto: string, ok: function(string): boolean}>} */
export const REGLAS = [
  { id: 'largo', texto: 'Al menos 8 caracteres', ok: (p) => p.length >= 8 },
  { id: 'mayuscula', texto: 'Una letra mayúscula', ok: (p) => /\p{Lu}/u.test(p) },
  { id: 'minuscula', texto: 'Una letra minúscula', ok: (p) => /\p{Ll}/u.test(p) },
  { id: 'numero', texto: 'Un número', ok: (p) => /\d/.test(p) },
  { id: 'especial', texto: 'Un carácter especial (! ? @ # $ %…)', ok: (p) => /[^\p{L}\d\s]/u.test(p) },
];

/** Indica si cumple todas las reglas y no pasa de 72 caracteres. */
export const cumpleReglas = (p) => p.length <= 72 && REGLAS.every((r) => r.ok(p));
/** Cumple las reglas y las dos escrituras coinciden. */
export const contrasenaValida = (password, confirmar) => cumpleReglas(password) && password === confirmar;
