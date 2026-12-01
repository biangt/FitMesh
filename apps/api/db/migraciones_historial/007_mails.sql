-- 007: registro de todos los mails que genera la app (enviados, simulados o con error).
-- Sirve para que el superadmin vea qué se avisó y a quién, y para detectar fallas de envío.
CREATE TABLE mails_enviados (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  para      TEXT NOT NULL,
  asunto    TEXT NOT NULL,
  tipo      TEXT NOT NULL,                       -- ej: 'solicitud_nueva', 'plan_activado'
  texto     TEXT NOT NULL,                       -- versión en texto plano (para revisar qué se mandó)
  estado    TEXT NOT NULL CHECK (estado IN ('enviado', 'simulado', 'error')),
  error     TEXT,
  creado_en TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_mails_creado ON mails_enviados (creado_en DESC);
