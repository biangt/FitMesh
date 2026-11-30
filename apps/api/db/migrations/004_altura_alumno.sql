-- 004: el alumno puede cargar su altura (dato opcional que ve su profe asignado).
ALTER TABLE alumnos ADD COLUMN altura_cm INTEGER CHECK (altura_cm IS NULL OR altura_cm BETWEEN 100 AND 250);
