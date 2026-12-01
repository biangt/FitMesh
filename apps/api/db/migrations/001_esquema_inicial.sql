-- ============================================================================================
-- FitMesh · ESQUEMA DEFINITIVO (SQLite)
-- Resume en una sola migración las 9 migraciones del desarrollo (ver docs/migraciones.md).
-- Una base nueva (producción) arranca de acá. Fechas en texto ISO (AAAA-MM-DD o AAAA-MM-DD HH:MM:SS).
-- Booleanos: 0 / 1. Las migraciones que vengan después se numeran 002, 003, ...
-- ============================================================================================

-- ---------- 1. USUARIOS ----------
CREATE TABLE usuarios (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  email          TEXT NOT NULL UNIQUE,
  password_hash  TEXT NOT NULL,
  nombre         TEXT NOT NULL,
  rol            TEXT NOT NULL CHECK (rol IN ('superadmin', 'entrenador', 'atleta')),
  activo         INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0, 1)),
  creado_en      TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ---------- 2. PLANES DE SUSCRIPCIÓN Y AGRUPACIONES (lo que vende FitMesh) ----------
CREATE TABLE planes_suscripcion (
  id                 INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre             TEXT NOT NULL,
  max_alumnos        INTEGER NOT NULL CHECK (max_alumnos > 0),
  precio             REAL NOT NULL DEFAULT 0,      -- USD por mes
  activo             INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0, 1)),
  precio_cupo_extra  REAL NOT NULL DEFAULT 0       -- USD por mes por cada cupo extra vigente
);

CREATE TABLE agrupaciones (
  id                 INTEGER PRIMARY KEY AUTOINCREMENT,
  nombre             TEXT NOT NULL,
  codigo_invitacion  TEXT NOT NULL UNIQUE,   -- lo comparten para pedir ingreso
  codigo_dueno       TEXT UNIQUE,            -- un solo uso: lo canjea quien será dueño; NULL = ya canjeado
  plan_id            INTEGER NOT NULL REFERENCES planes_suscripcion(id),
  estado             TEXT NOT NULL DEFAULT 'activa' CHECK (estado IN ('activa', 'en_gracia', 'suspendida')),
                     -- Se guarda 'activa' o 'suspendida' (manual). La gracia y la suspensión por vencimiento se calculan con vence_el.
  vence_el           TEXT,                   -- vencimiento de la suscripción
  dias_gracia        INTEGER NOT NULL DEFAULT 7 CHECK (dias_gracia >= 0),
  creada_en          TEXT NOT NULL DEFAULT (datetime('now')),
  localidad          TEXT,
  dueno_email        TEXT                    -- email de la persona dueña invitada (junto con codigo_dueno)
);
CREATE INDEX idx_agrupaciones_dueno_email ON agrupaciones(dueno_email);

-- Cupos extra acordados en privado. Límite efectivo = plan.max_alumnos + extras vigentes.
CREATE TABLE cupos_extra (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  agrupacion_id   INTEGER NOT NULL REFERENCES agrupaciones(id),
  cantidad        INTEGER NOT NULL CHECK (cantidad > 0),
  vigente_desde   TEXT NOT NULL,
  vigente_hasta   TEXT NOT NULL,
  monto_acordado  REAL,                      -- USD por mes; si es NULL se usa cantidad × tarifa del plan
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

-- ---------- 3. MEMBRESÍAS (un usuario pertenece a UNA sola agrupación a la vez) ----------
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
-- Una sola membresía vigente (pendiente o activa) por usuario; las demás quedan como historial.
CREATE UNIQUE INDEX uq_membresia_vigente ON membresias(usuario_id) WHERE estado IN ('pendiente', 'activa');
-- Una sola persona dueña activa por agrupación.
CREATE UNIQUE INDEX uq_agrupacion_dueno ON membresias(agrupacion_id) WHERE es_dueno = 1 AND estado = 'activa';
CREATE INDEX idx_membresias_agrupacion ON membresias(agrupacion_id, estado);

-- ---------- 4. ALUMNOS ----------
-- Datos de salud (fecha_nac, altura_cm, alimentacion, patologias): solo los ven el alumno y su profesor asignado.
CREATE TABLE alumnos (
  usuario_id      INTEGER PRIMARY KEY REFERENCES usuarios(id),
  entrenador_id   INTEGER REFERENCES usuarios(id),   -- NULL = sin profesor asignado (panel general)
  cuota_estado    TEXT NOT NULL DEFAULT 'al_dia' CHECK (cuota_estado IN ('al_dia', 'vencida')),  -- lo marca el profesor a mano
  cuota_vence_el  TEXT,
  fecha_nac       TEXT,
  altura_cm       INTEGER CHECK (altura_cm IS NULL OR altura_cm BETWEEN 100 AND 250),
  alimentacion    TEXT,
  patologias      TEXT
);
CREATE INDEX idx_alumnos_entrenador ON alumnos(entrenador_id);

-- Quién fue el profesor de cada alumno y entre qué fechas
CREATE TABLE historial_entrenador (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  alumno_id      INTEGER NOT NULL REFERENCES alumnos(usuario_id),
  entrenador_id  INTEGER REFERENCES usuarios(id),    -- NULL = quedó sin asignar
  desde          TEXT NOT NULL DEFAULT (datetime('now')),
  hasta          TEXT
);

-- Peso y comentario de salud que carga el alumno (dato sensible)
CREATE TABLE registros_medida (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  alumno_id         INTEGER NOT NULL REFERENCES alumnos(usuario_id),
  fecha             TEXT NOT NULL DEFAULT (date('now')),
  peso_kg           REAL,
  comentario_salud  TEXT
);

-- ---------- 5. EJERCICIOS Y PLANES (running: 4 semanas, 1 a 7 "Día N" por semana) ----------
-- Los ejercicios se "archivan" (activo = 0) en vez de borrarse: pueden estar usados en planes asignados.
CREATE TABLE ejercicios (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  agrupacion_id  INTEGER NOT NULL REFERENCES agrupaciones(id),
  nombre         TEXT NOT NULL,
  descripcion    TEXT,
  categoria      TEXT NOT NULL DEFAULT 'correr' CHECK (categoria IN ('correr', 'complementario', 'fuerza')),
  activo         INTEGER NOT NULL DEFAULT 1 CHECK (activo IN (0, 1))
);
CREATE UNIQUE INDEX uq_ejercicio_nombre ON ejercicios(agrupacion_id, lower(nombre));

-- Un plan es una PLANTILLA reutilizable o la COPIA asignada a un alumno.
-- Estados guardados: borrador, activo, finalizado, cancelado. "Programado / en curso / terminado" se calculan con las fechas.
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
  indicaciones        TEXT,
  CHECK ((es_plantilla = 1 AND alumno_id IS NULL) OR (es_plantilla = 0 AND alumno_id IS NOT NULL))
);
CREATE INDEX idx_planes_alumno ON planes(alumno_id);

CREATE TABLE plan_sesiones (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  plan_id      INTEGER NOT NULL REFERENCES planes(id) ON DELETE CASCADE,
  semana       INTEGER NOT NULL CHECK (semana BETWEEN 1 AND 4),
  dia          INTEGER NOT NULL CHECK (dia BETWEEN 1 AND 7),   -- "Día 1" ... "Día 7" de esa semana
  titulo       TEXT,
  es_descanso  INTEGER NOT NULL DEFAULT 0 CHECK (es_descanso IN (0, 1)),
  UNIQUE (plan_id, semana, dia)
);

CREATE TABLE sesion_ejercicios (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  sesion_id     INTEGER NOT NULL REFERENCES plan_sesiones(id) ON DELETE CASCADE,
  ejercicio_id  INTEGER NOT NULL REFERENCES ejercicios(id),
  orden         INTEGER NOT NULL,
  series        INTEGER CHECK (series IS NULL OR series > 0),
  cantidad      REAL    CHECK (cantidad IS NULL OR cantidad > 0),
  unidad        TEXT    CHECK (unidad IS NULL OR unidad IN ('min', 'km', 'm')),
  descanso_seg  INTEGER CHECK (descanso_seg IS NULL OR descanso_seg >= 0),
  intensidad    TEXT,
  indicaciones  TEXT
);

-- ---------- 6. SEGUIMIENTO ----------
-- Si no hay fila para una sesión, se considera "pendiente".
CREATE TABLE sesiones_realizadas (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  sesion_id   INTEGER NOT NULL UNIQUE REFERENCES plan_sesiones(id) ON DELETE CASCADE,
  estado      TEXT NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'hecha', 'omitida')),
  fecha       TEXT NOT NULL DEFAULT (date('now')),
  comentario  TEXT
);

-- ---------- 7. MAILS Y SEGURIDAD ----------
-- Registro de todos los mails que genera la app (el superadmin lo ve en la pestaña Mails)
CREATE TABLE mails_enviados (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  para      TEXT NOT NULL,
  asunto    TEXT NOT NULL,
  tipo      TEXT NOT NULL,
  texto     TEXT NOT NULL,
  estado    TEXT NOT NULL CHECK (estado IN ('enviado', 'simulado', 'error')),
  error     TEXT,
  creado_en TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_mails_creado ON mails_enviados (creado_en DESC);

-- Avisos automáticos ya enviados (para no repetirlos): la clave identifica el aviso, ej. 'venc7:3:2027-01-10'
CREATE TABLE avisos_enviados (
  clave     TEXT PRIMARY KEY,
  creado_en TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Pedidos de "olvidé mi contraseña". Del token solo se guarda su hash.
CREATE TABLE reset_passwords (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expira_en  TEXT NOT NULL,
  usado_en   TEXT,
  creado_en  TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX idx_reset_usuario ON reset_passwords (usuario_id);

-- ---------- 8. DATOS DE REFERENCIA (hacen falta en producción) ----------
-- Planes de suscripción en USD por mes. Se pueden ajustar desde la base sin tocar el código.
INSERT INTO planes_suscripcion (nombre, max_alumnos, precio, precio_cupo_extra) VALUES
  ('Básico', 30,  20, 1.00),
  ('Medio',  80,  45, 0.75),
  ('Grande', 150, 75, 0.60);

-- ============================================================================================
-- Reglas que valida la API (no se expresan bien solo con SQL):
--  * alumnos.entrenador_id debe ser un profesor con membresía activa en la MISMA agrupación.
--  * Al aprobar un alumno: alumnos activos < plan.max_alumnos + cupos extra vigentes (409 si no).
--  * Cada pedido verifica el estado de la agrupación (suspendida => 403 AGRUPACION_SUSPENDIDA).
--  * Toda consulta filtra por agrupación (aislamiento entre agrupaciones).
--  * Un profesor ve solo a sus alumnos; datos de salud solo el alumno y su profesor asignado.
--  * Canjear codigo_dueno: el profesor queda como dueño y el código pasa a NULL.
-- ============================================================================================
