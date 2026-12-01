-- 008: marca de avisos automáticos ya enviados, para no repetir el mismo mail cada vez que corre la revisión diaria.
CREATE TABLE avisos_enviados (
  clave     TEXT PRIMARY KEY,                    -- ej: 'venc7:3:2027-01-10'
  creado_en TEXT NOT NULL DEFAULT (datetime('now'))
);
