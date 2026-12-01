-- 009: pedidos de "olvidé mi contraseña". Del token solo se guarda su hash (como una contraseña):
-- si alguien leyera la base, no podría usar los links pendientes.
CREATE TABLE reset_passwords (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expira_en  TEXT NOT NULL,                      -- 1 hora después de pedirlo (UTC)
  usado_en   TEXT,
  creado_en  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_reset_usuario ON reset_passwords (usuario_id);
