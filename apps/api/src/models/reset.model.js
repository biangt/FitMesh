// Capa "model": pedidos de recuperación de contraseña.
const db = require('../config/db');

// Cualquier pedido anterior sin usar queda anulado: solo sirve el último link
function crear(usuarioId, tokenHash, minutosDeVida = 60) {
  db.transaction(() => {
    db.prepare(`UPDATE reset_passwords SET usado_en = datetime('now') WHERE usuario_id = ? AND usado_en IS NULL`).run(usuarioId);
    db.prepare(`INSERT INTO reset_passwords (usuario_id, token_hash, expira_en) VALUES (?, ?, datetime('now', ?))`)
      .run(usuarioId, tokenHash, `+${minutosDeVida} minutes`);
  })();
}

// ¿Pidió un link hace menos de N segundos? (evita que alguien llene de mails a otra persona)
function pidioHace(usuarioId, segundos) {
  return !!db
    .prepare(`SELECT 1 FROM reset_passwords WHERE usuario_id = ? AND creado_en > datetime('now', ?)`)
    .get(usuarioId, `-${segundos} seconds`);
}

function buscarVigente(tokenHash) {
  return db
    .prepare(`SELECT id, usuario_id FROM reset_passwords WHERE token_hash = ? AND usado_en IS NULL AND expira_en > datetime('now')`)
    .get(tokenHash);
}

// Cambia la contraseña y gasta el link en una sola transacción
function usar(resetId, usuarioId, passwordHash) {
  return db.transaction(() => {
    const gastado = db.prepare(`UPDATE reset_passwords SET usado_en = datetime('now') WHERE id = ? AND usado_en IS NULL`).run(resetId);
    if (gastado.changes !== 1) return false;
    db.prepare('UPDATE usuarios SET password_hash = ? WHERE id = ?').run(passwordHash, usuarioId);
    db.prepare(`UPDATE reset_passwords SET usado_en = COALESCE(usado_en, datetime('now')) WHERE usuario_id = ?`).run(usuarioId);
    return true;
  })();
}

module.exports = { crear, pidioHace, buscarVigente, usar };
