/**
 * @fileoverview Capa "model": es la ÚNICA que habla con la base de datos.
 * Acá solo hay consultas SQL; ninguna regla de negocio.
 */

const db = require('../config/db');
const membresias = require('./membresias.model');

/**
 * Usuario completo (incluye password_hash): solo para autenticar.
 * @param {string} email
 * @returns {Promise<object|undefined>}
 */
async function buscarPorEmail(email) {
  return db.prepare('SELECT * FROM usuarios WHERE email = ?').get(email);
}

/**
 * Usuario sin contraseña, con su membresía vigente.
 * @param {number} id
 * @returns {Promise<object|undefined>}
 */
async function buscarPorId(id) {
  // No devolvemos password_hash: nadie fuera del login lo necesita
  const usuario = await db
    .prepare('SELECT id, nombre, email, rol, activo FROM usuarios WHERE id = ?')
    .get(id);
  if (!usuario) return undefined;
  // null si todavía no pidió ingreso a ninguna agrupación (o es superadmin)
  usuario.membresia = (await membresias.buscarVigentePorUsuario(id)) || null;
  return usuario;
}

/**
 * Crea un usuario.
 * @param {{nombre: string, email: string, passwordHash: string, rol: string}} datos
 * @returns {Promise<object>}
 */
async function crear({ nombre, email, passwordHash, rol }) {
  const resultado = await db
    .prepare(
      `INSERT INTO usuarios (nombre, email, password_hash, rol)
       VALUES (?, ?, ?, ?)`
    )
    .run(nombre, email, passwordHash, rol);
  return buscarPorId(resultado.lastInsertRowid);
}

/**
 * Registro de la persona dueña de una agrupación, TODO junto en una transacción:
 *   1) "gasta" el código de dueño (queda en NULL), 2) crea el usuario, 3) lo hace dueño.
 * Si algo falla (por ejemplo, el email ya existe), no se guarda nada y el código sigue sirviendo.
 * Si el código ya lo había canjeado otra persona, el paso 1 no cambia ninguna fila y devolvemos null.
 * @param {{nombre: string, email: string, passwordHash: string, agrupacionId: number}} datos
 * @returns {Promise<?object>}
 */
async function crearComoDueno({ nombre, email, passwordHash, agrupacionId }) {
  const registrar = db.transaction(async () => {
    const gastado = await db
      .prepare('UPDATE agrupaciones SET codigo_dueno = NULL WHERE id = ? AND codigo_dueno IS NOT NULL')
      .run(agrupacionId);
    if (gastado.changes !== 1) return null;

    const usuario = await db
      .prepare(
        `INSERT INTO usuarios (nombre, email, password_hash, rol)
         VALUES (?, ?, ?, 'entrenador')`
      )
      .run(nombre, email, passwordHash);

    await db.prepare(
      `INSERT INTO membresias (usuario_id, agrupacion_id, es_dueno, estado, resuelta_en)
       VALUES (?, ?, 1, 'activa', ahora())`
    ).run(usuario.lastInsertRowid, agrupacionId);

    return usuario.lastInsertRowid;
  });

  const id = await registrar();
  return id ? buscarPorId(id) : null;
}

module.exports = { buscarPorEmail, buscarPorId, crear, crearComoDueno };
