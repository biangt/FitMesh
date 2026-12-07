-- 1) Archivar alumnos: NULL = activo; con fecha = archivado (no se borra, no ocupa cupo, se puede desarchivar)
ALTER TABLE alumnos ADD COLUMN archivado_en  TEXT;
ALTER TABLE alumnos ADD COLUMN archivado_por INTEGER REFERENCES usuarios(id);
CREATE INDEX idx_alumnos_archivado ON alumnos(archivado_en);

-- 2) Altura mínima 50 cm (antes 100): hay personas de baja estatura
ALTER TABLE alumnos DROP CONSTRAINT IF EXISTS alumnos_altura_cm_check;
ALTER TABLE alumnos ADD CONSTRAINT alumnos_altura_cm_check CHECK (altura_cm IS NULL OR altura_cm BETWEEN 50 AND 250);
