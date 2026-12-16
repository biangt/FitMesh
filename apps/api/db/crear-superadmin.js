/**
 * @fileoverview Crea el PRIMER superadmin en producción (el seed es solo para desarrollo).
 * Uso:  npm run crear-superadmin -- "Nombre Apellido" mail@dominio.com
 * La contraseña se pide por consola (no queda en el historial ni en ningún archivo).
 */

const readline = require('readline');
const bcrypt = require('bcryptjs');
const db = require('../src/config/db');
const { errorDePassword } = require('../src/utils/password');

const [nombre, email] = process.argv.slice(2);
if (!nombre || !email || !email.includes('@')) {
  console.error('Uso: npm run crear-superadmin -- "Nombre Apellido" mail@dominio.com');
  process.exit(1);
}
const correo = email.trim().toLowerCase();

const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
// Oculta lo que se escribe
rl._writeToOutput = (t) => { if (!rl._ocultar) rl.output.write(t); };
/**
 * Hace una pregunta por consola sin mostrar lo que se escribe.
 * @param {string} texto - Pregunta a mostrar.
 * @returns {Promise<string>} Lo que escribió la persona.
 */
function pedir(texto) {
  return new Promise((ok) => {
    rl.output.write(texto);
    rl._ocultar = true;
    rl.question('', (r) => { rl._ocultar = false; rl.output.write('\n'); ok(r); });
  });
}

/** Valida los datos, pide la contraseña dos veces e inserta el superadmin. */
(async () => {
  const p1 = await pedir('Contraseña: ');
  const p2 = await pedir('Repetí la contraseña: ');
  rl.close();
  const existe = await db.prepare('SELECT 1 FROM usuarios WHERE email = ?').get(correo);
  if (existe) { console.error('Ya existe un usuario con ese mail.'); process.exit(1); }
  const error = errorDePassword(p1);
  if (error) { console.error(error); process.exit(1); }
  if (p1 !== p2) { console.error('Las contraseñas no coinciden.'); process.exit(1); }
  await db.prepare("INSERT INTO usuarios (nombre, email, password_hash, rol) VALUES (?, ?, ?, 'superadmin')")
    .run(nombre.trim(), correo, bcrypt.hashSync(p1, 10));
  console.log(`Superadmin creado: ${correo}`);
  await db.cerrar();
})().catch((e) => { console.error(e.message); process.exit(1); });
