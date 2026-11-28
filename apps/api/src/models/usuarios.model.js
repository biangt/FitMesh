// Capa "model": es la ÚNICA que habla con la base de datos.
// Acá solo hay consultas SQL; ninguna regla de negocio.
const db = require('../config/db');
const membresias = require('./membresias.model');

function buscarPorEmail(email) {
  return db.prepare('SELECT * FROM usuarios WHERE email = ?').get(email);
}

function buscarPorId(id) {
  // No devolvemos password_hash: nadie fuera del login lo necesita
  const usuario = db
    .prepare('SELECT id, nombre, email, rol, activo FROM usuarios WHERE id = ?')
    .get(id);
  if (!usuario) return undefined;
  // null si todavía no pidió ingreso a ninguna agrupación (o es superadmin)
  usuario.membresia = membresias.buscarVigentePorUsuario(id) || null;
  return usuario;
}

function crear({ nombre, email, passwordHash, rol }) {
  const resultado = db
    .prepare(
      `INSERT INTO usuarios (nombre, email, password_hash, rol)
       VALUES (?, ?, ?, ?)`
    )
    .run(nombre, email, passwordHash, rol);
  return buscarPorId(resultado.lastInsertRowid);
}

// Registro de la persona dueña de una agrupación, TODO junto en una transacción:
//   1) "gasta" el código de dueño (queda en NULL), 2) crea el usuario, 3) lo hace dueño.
// Si algo falla (por ejemplo, el email ya existe), no se guarda nada y el código sigue sirviendo.
// Si el código ya lo había canjeado otra persona, el paso 1 no cambia ninguna fila y devolvemos null.
function crearComoDueno({ nombre, email, passwordHash, agrupacionId }) {
  const registrar = db.transaction(() => {
    const gastado = db
      .prepare('UPDATE agrupaciones SET codigo_dueno = NULL WHERE id = ? AND codigo_dueno IS NOT NULL')
      .run(agrupacionId);
    if (gastado.changes !== 1) return null;

    const usuario = db
      .prepare(
        `INSERT INTO usuarios (nombre, email, password_hash, rol)
         VALUES (?, ?, ?, 'entrenador')`
      )
      .run(nombre, email, passwordHash);

    db.prepare(
      `INSERT INTO membresias (usuario_id, agrupacion_id, es_dueno, estado, resuelta_en)
       VALUES (?, ?, 1, 'activa', datetime('now'))`
    ).run(usuario.lastInsertRowid, agrupacionId);

    return usuario.lastInsertRowid;
  });

  const id = registrar();
  return id ? buscarPorId(id) : null;
}

module.exports = { buscarPorEmail, buscarPorId, crear, crearComoDueno };
