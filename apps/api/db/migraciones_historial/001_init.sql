-- Esquema FitMesh (SQLite). Fechas en texto ISO (YYYY-MM-DD o YYYY-MM-DD HH:MM:SS).
-- Booleanos: 0 / 1.

-- ============================================================
-- 1. USUARIOS
-- ============================================================
CREATE TABLE usuarios (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  email          TEXT NOT NULL UNIQUE,
  password_hash  TEXT NOT NULL,
  nombre         TEXT NOT NULL,
  rol            TEXT NOT NULL CHECK (rol IN ('superadmin', 'entrenador', 'atleta')),
  activo         INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0, 1)),
  creado_en      TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ============================================================
-- 2. PLANES DE SUSCRIPCIÓN Y AGRUPACIONES (lo que vende FitMesh)
-- ============================================================
CREATE TABLE planes_suscripcion (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre       TEXT NOT NULL,
  max_alumnos  INTEGER NOT NULL CHECK (max_alumnos > 0),
  precio       REAL NOT NULL DEFAULT 0,      -- referencial
  activo       INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0, 1))
);

CREATE TABLE agrupaciones (
  id                 INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre             TEXT NOT NULL,
  codigo_invitacion  TEXT NOT NULL UNIQUE,   -- lo comparten para pedir ingreso
  codigo_dueno       TEXT UNIQUE,            -- un solo uso: lo canjea el primer entrenador que será dueño; NULL = ya canjeado
  plan_id            INTEGER NOT NULL REFERENCES planes_suscripcion(id),
  estado             TEXT NOT NULL DEFAULT 'activa' CHECK (estado IN ('activa', 'en_gracia', 'suspendida')),
  vence_el           TEXT,                   -- fecha de vencimiento de la suscripción
  dias_gracia        INTEGER NOT NULL DEFAULT 7 CHECK (dias_gracia >= 0),
  creada_en          TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Cupos extra acordados en privado. Límite efectivo = plan.max_alumnos + extras vigentes.
CREATE TABLE cupos_extra (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  agrupacion_id   INTEGER NOT NULL REFERENCES agrupaciones(id),
  cantidad        INTEGER NOT NULL CHECK (cantidad > 0),
  vigente_desde   TEXT NOT NULL,
  vigente_hasta   TEXT NOT NULL,
  monto_acordado  REAL,                      -- registro interno, no es un pago
  nota            TEXT,                      -- nota privada del superadmin
  creado_por      INTEGER NOT NULL REFERENCES usuarios(id),
  CHECK (vigente_hasta >= vigente_desde)
);

-- Historial de cambios de plan: el cambio rige desde "cambiado_en"
CREATE TABLE cambios_plan_agrupacion (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  agrupacion_id   INTEGER NOT NULL REFERENCES agrupaciones(id),
  plan_anterior   INTEGER REFERENCES planes_suscripcion(id),
  plan_nuevo      INTEGER NOT NULL REFERENCES planes_suscripcion(id),
  cambiado_en     TEXT NOT NULL DEFAULT (datetime('now')),
  cambiado_por    INTEGER NOT NULL REFERENCES usuarios(id)
);

-- Pagos que recibe FitMesh por el servicio (registro propio, sin pasarela de pago)
CREATE TABLE pagos_agrupacion (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  agrupacion_id   INTEGER NOT NULL REFERENCES agrupaciones(id),
  fecha           TEXT NOT NULL,
  monto           REAL NOT NULL CHECK (monto >= 0),
  periodo         TEXT NOT NULL CHECK (periodo GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]'),  -- mes que cubre, ej. 2026-11
  nota            TEXT,
  registrado_por  INTEGER NOT NULL REFERENCES usuarios(id)   -- superadmin
);

-- ============================================================
-- 3. MEMBRESÍA (un usuario pertenece a UNA sola agrupación a la vez)
-- ============================================================
CREATE TABLE membresias (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id      INTEGER NOT NULL REFERENCES usuarios(id),
  agrupacion_id   INTEGER NOT NULL REFERENCES agrupaciones(id),
  es_dueno        INTEGER NOT NULL DEFAULT 0 CHECK (es_dueno IN (0, 1)),
  estado          TEXT NOT NULL DEFAULT 'pendiente'
                  CHECK (estado IN ('pendiente', 'activa', 'rechazada', 'cancelada', 'baja')),
  solicitada_en   TEXT NOT NULL DEFAULT (datetime('now')),
  resuelta_en     TEXT,
  resuelta_por    INTEGER REFERENCES usuarios(id)
);
-- Una sola membresía vigente (pendiente o activa) por usuario. Las rechazadas/canceladas/bajas quedan como historial.
CREATE UNIQUE INDEX uq_membresia_vigente ON membresias(usuario_id) WHERE estado IN ('pendiente', 'activa');
-- Una sola persona dueña activa por agrupación.
CREATE UNIQUE INDEX uq_agrupacion_dueno ON membresias(agrupacion_id) WHERE es_dueno = 1 AND estado = 'activa';
CREATE INDEX idx_membresias_agrupacion ON membresias(agrupacion_id, estado);

-- ============================================================
-- 4. ALUMNOS
-- ============================================================
CREATE TABLE alumnos (
  usuario_id      INTEGER PRIMARY KEY REFERENCES usuarios(id),
  entrenador_id   INTEGER REFERENCES usuarios(id),   -- NULL = sin entrenador asignado (panel general)
  cuota_estado    TEXT NOT NULL DEFAULT 'al_dia' CHECK (cuota_estado IN ('al_dia', 'vencida')),  -- lo marca el entrenador
  cuota_vence_el  TEXT,
  fecha_nac       TEXT
);
CREATE INDEX idx_alumnos_entrenador ON alumnos(entrenador_id);

-- Quién fue el entrenador de cada alumno y entre qué fechas
CREATE TABLE historial_entrenador (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  alumno_id      INTEGER NOT NULL REFERENCES alumnos(usuario_id),
  entrenador_id  INTEGER REFERENCES usuarios(id),    -- NULL = quedó sin asignar
  desde          TEXT NOT NULL DEFAULT (datetime('now')),
  hasta          TEXT
);

-- Pagos del alumno a su entrenador (registro del entrenador)
CREATE TABLE pagos_alumno (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  alumno_id       INTEGER NOT NULL REFERENCES alumnos(usuario_id),
  fecha           TEXT NOT NULL,
  monto           REAL NOT NULL CHECK (monto >= 0),
  periodo         TEXT NOT NULL CHECK (periodo GLOB '[0-9][0-9][0-9][0-9]-[01][0-9]'),
  nota            TEXT,
  registrado_por  INTEGER NOT NULL REFERENCES usuarios(id)   -- entrenador
);

-- Peso y comentarios de salud que carga el alumno.
-- Dato sensible: solo lo ven el alumno y su entrenador asignado (se valida en la API).
CREATE TABLE registros_medida (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  alumno_id         INTEGER NOT NULL REFERENCES alumnos(usuario_id),
  fecha             TEXT NOT NULL DEFAULT (date('now')),
  peso_kg           REAL,
  comentario_salud  TEXT
);

-- ============================================================
-- 5. EJERCICIOS Y PLANES
-- ============================================================
CREATE TABLE ejercicios (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  agrupacion_id  INTEGER NOT NULL REFERENCES agrupaciones(id),
  nombre         TEXT NOT NULL,
  descripcion    TEXT
);

-- Un plan puede ser PLANTILLA reutilizable o la COPIA asignada a un alumno.
CREATE TABLE planes (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  agrupacion_id       INTEGER NOT NULL REFERENCES agrupaciones(id),
  creado_por          INTEGER NOT NULL REFERENCES usuarios(id),
  nombre              TEXT NOT NULL,
  es_plantilla        INTEGER NOT NULL DEFAULT 0 CHECK (es_plantilla IN (0, 1)),
  plantilla_origen_id INTEGER REFERENCES planes(id) ON DELETE SET NULL,
  alumno_id           INTEGER REFERENCES alumnos(usuario_id),   -- NULL si es plantilla
  estado              TEXT NOT NULL DEFAULT 'borrador'
                      CHECK (estado IN ('borrador', 'activo', 'finalizado', 'cancelado')),
  fecha_inicio        TEXT,
  fecha_fin           TEXT,
  creado_en           TEXT NOT NULL DEFAULT (datetime('now')),
  CHECK ((es_plantilla = 1 AND alumno_id IS NULL) OR (es_plantilla = 0 AND alumno_id IS NOT NULL))
);
CREATE INDEX idx_planes_alumno ON planes(alumno_id);

CREATE TABLE plan_sesiones (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  plan_id     INTEGER NOT NULL REFERENCES planes(id) ON DELETE CASCADE,
  semana      INTEGER NOT NULL DEFAULT 1 CHECK (semana >= 1),
  dia_semana  INTEGER CHECK (dia_semana BETWEEN 1 AND 7),   -- 1 = lunes ... 7 = domingo
  orden       INTEGER NOT NULL,
  nombre      TEXT NOT NULL,                                -- ej.: "Tren superior"
  UNIQUE (plan_id, semana, orden)
);

CREATE TABLE sesion_ejercicios (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  sesion_id     INTEGER NOT NULL REFERENCES plan_sesiones(id) ON DELETE CASCADE,
  ejercicio_id  INTEGER NOT NULL REFERENCES ejercicios(id),
  orden         INTEGER NOT NULL,
  series        INTEGER,
  repeticiones  TEXT,          -- admite "10", "8-12", "30s", "20 min"
  descanso_seg  INTEGER,
  indicaciones  TEXT
);

-- ============================================================
-- 6. SEGUIMIENTO (estado de la sesión + comentario)
-- Si no hay fila para una sesión, se considera "pendiente".
-- ============================================================
CREATE TABLE sesiones_realizadas (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  sesion_id   INTEGER NOT NULL UNIQUE REFERENCES plan_sesiones(id) ON DELETE CASCADE,
  estado      TEXT NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'hecha', 'omitida')),
  fecha       TEXT NOT NULL DEFAULT (date('now')),
  comentario  TEXT      -- opcional, para el entrenador
);

-- ============================================================
-- Reglas que valida la API (no se expresan bien solo con SQL):
--  * alumnos.entrenador_id debe ser un entrenador con membresía activa en la MISMA agrupación.
--  * Al aprobar un alumno: alumnos activos < plan.max_alumnos + SUM(cupos_extra vigentes).
--    Si se superó el límite, solo se frena la aprobación de ALUMNOS nuevos (los entrenadores sí).
--  * Cada request verifica agrupaciones.estado (suspendida => 403).
--  * Estado en_gracia: pasó vence_el pero dentro de dias_gracia => funciona con aviso.
--  * Toda consulta filtra por agrupacion_id (aislamiento entre agrupaciones).
--  * Un entrenador ve solo a sus alumnos; el dueño ve todos los de la agrupación.
--  * registros_medida: solo el alumno y su entrenador asignado.
--  * Al dar de baja a un entrenador: sus alumnos pasan a entrenador_id = NULL (y se cierra su historial).
--  * Canjear codigo_dueno: el entrenador queda como dueño y el código pasa a NULL.
-- ============================================================
