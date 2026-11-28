-- 003: el plan se adapta a running.
--  * Siempre 4 semanas; cada semana tiene de 1 a 7 "días" (Día 1, Día 2...) que no dependen del calendario.
--  * Un día puede ser de descanso.
--  * Cada ejercicio del día se mide con cantidad + unidad (min, km, m), series, pausa e intensidad.
-- Estas tablas todavía no tenían datos, por eso se pueden rehacer sin perder nada.

DROP TABLE sesiones_realizadas;
DROP TABLE sesion_ejercicios;
DROP TABLE plan_sesiones;

CREATE TABLE plan_sesiones (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  plan_id      INTEGER NOT NULL REFERENCES planes(id) ON DELETE CASCADE,
  semana       INTEGER NOT NULL CHECK (semana BETWEEN 1 AND 4),
  dia          INTEGER NOT NULL CHECK (dia BETWEEN 1 AND 7),   -- "Día 1" ... "Día 7" de esa semana
  titulo       TEXT,                                           -- opcional: "Series", "Fondo largo"
  es_descanso  INTEGER NOT NULL DEFAULT 0 CHECK (es_descanso IN (0, 1)),
  UNIQUE (plan_id, semana, dia)
);

CREATE TABLE sesion_ejercicios (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  sesion_id     INTEGER NOT NULL REFERENCES plan_sesiones(id) ON DELETE CASCADE,
  ejercicio_id  INTEGER NOT NULL REFERENCES ejercicios(id),
  orden         INTEGER NOT NULL,
  series        INTEGER CHECK (series IS NULL OR series > 0),          -- ej.: 6 (en "6 × 400 m")
  cantidad      REAL    CHECK (cantidad IS NULL OR cantidad > 0),      -- ej.: 400
  unidad        TEXT    CHECK (unidad IS NULL OR unidad IN ('min', 'km', 'm')),
  descanso_seg  INTEGER CHECK (descanso_seg IS NULL OR descanso_seg >= 0),
  intensidad    TEXT,                                          -- texto libre: ritmo, zona o sensación
  indicaciones  TEXT
);

CREATE TABLE sesiones_realizadas (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  sesion_id   INTEGER NOT NULL UNIQUE REFERENCES plan_sesiones(id) ON DELETE CASCADE,
  estado      TEXT NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'hecha', 'omitida')),
  fecha       TEXT NOT NULL DEFAULT (date('now')),
  comentario  TEXT
);

-- Biblioteca de ejercicios: categoría y baja lógica (se "archivan" en vez de borrarse,
-- porque pueden estar usados en planes ya asignados).
ALTER TABLE ejercicios ADD COLUMN categoria TEXT NOT NULL DEFAULT 'correr'
  CHECK (categoria IN ('correr', 'complementario', 'fuerza'));
ALTER TABLE ejercicios ADD COLUMN activo INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0, 1));
CREATE UNIQUE INDEX uq_ejercicio_nombre ON ejercicios(agrupacion_id, lower(nombre));
