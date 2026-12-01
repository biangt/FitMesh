// Capa "model": pedidos de recuperación de contraseña.
const db = require('../config/db');

// Cualquier pedido anterior sin usar queda anulado: solo sirve el último link
async function crear(usuarioId, tokenHash, minutosDeVida = 60) {
  await db.transaction(async () => {
    await db.prepare(`UPDATE reset_passwords SET usado_en = ahora() WHERE usuario_id = ? AND usado_en IS NULL`).run(usuarioId);
    await db.prepare(`INSERT INTO reset_passwords (usuario_id, token_hash, expira_en) VALUES (?, ?, ahora(?))`)
      .run(usuarioId, tokenHash, `+${minutosDeVida} minutes`);
  })();
}

// ¿Pidió un link hace menos de N segundos? (evita que alguien llene de mails a otra persona)
async function pidioHace(usuarioId, segundos) {
  return !!(await db
    .prepare(`SELECT 1 FROM reset_passwords WHERE usuario_id = ? AND creado_en > ahora(?)`)
    .get(usuarioId, `-${segundos} seconds`));
}

async function buscarVigente(tokenHash) {
  return db
    .prepare(`SELECT id, usuario_id FROM reset_passwords WHERE token_hash = ? AND usado_en IS NULL AND expira_en > ahora()`)
    .get(tokenHash);
}

// Cambia la contraseña y gasta el link en una sola transacción
async function usar(resetId, usuarioId, passwordHash) {
  return db.transaction(async () => {
    const gastado = await db.prepare(`UPDATE reset_passwords SET usado_en = ahora() WHERE id = ? AND usado_en IS NULL`).run(resetId);
    if (gastado.changes !== 1) return false;
    await db.prepare('UPDATE usuarios SET password_hash = ? WHERE id = ?').run(passwordHash, usuarioId);
    await db.prepare(`UPDATE reset_passwords SET usado_en = COALESCE(usado_en, ahora()) WHERE usuario_id = ?`).run(usuarioId);
    return true;
  })();
}

module.exports = { crear, pidioHace, buscarVigente, usar };
