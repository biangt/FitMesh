// Capa "model": registro de mails y búsqueda de destinatarios.
const db = require('../config/db');

async function registrar({ para, asunto, tipo, texto, estado, error = null }) {
  const r = await db
    .prepare('INSERT INTO mails_enviados (para, asunto, tipo, texto, estado, error) VALUES (?, ?, ?, ?, ?, ?)')
    .run(para, asunto, tipo, texto, estado, error);
  return r.lastInsertRowid;
}

async function marcar(id, estado, error = null) {
  await db.prepare('UPDATE mails_enviados SET estado = ?, error = ? WHERE id = ?').run(estado, error, id);
}

async function listar(limite = 300) {
  return db
    .prepare('SELECT id, para, asunto, tipo, texto, estado, error, creado_en FROM mails_enviados ORDER BY id DESC LIMIT ?')
    .all(limite);
}

async function usuario(id) {
  return db.prepare('SELECT id, nombre, email FROM usuarios WHERE id = ?').get(id);
}

async function agrupacion(id) {
  return db.prepare('SELECT id, nombre, dueno_email, vence_el FROM agrupaciones WHERE id = ?').get(id);
}

// Persona dueña de la agrupación: la que ya se registró, o si todavía no, el email con el que se dio de alta
async function dueno(agrupacionId) {
  const registrado = await db
    .prepare(
      `SELECT u.nombre, u.email FROM membresias m JOIN usuarios u ON u.id = m.usuario_id
       WHERE m.agrupacion_id = ? AND m.es_dueno = 1 AND m.estado = 'activa'`
    )
    .get(agrupacionId);
  if (registrado) return registrado;
  const a = await agrupacion(agrupacionId);
  return a ? { nombre: '', email: a.dueno_email } : undefined;
}

module.exports = { registrar, marcar, listar, usuario, agrupacion, dueno };
