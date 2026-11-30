-- 005: datos de perfil del alumno que no cambian de un día para otro (se suman a fecha_nac y altura_cm).
--  * alimentacion: vegetariano, vegano, celíaco, sin lactosa, etc.
--  * patologias: condiciones de salud que el profe debe tener en cuenta.
-- Son datos sensibles: solo los ven el alumno y su profe asignado.
ALTER TABLE alumnos ADD COLUMN alimentacion TEXT;
ALTER TABLE alumnos ADD COLUMN patologias TEXT;
