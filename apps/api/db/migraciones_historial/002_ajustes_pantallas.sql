-- Ajustes pedidos por las pantallas (se aplica sobre 001 sin borrar datos).

-- Cuadro "Indicaciones para <alumno>" del plan mensual
ALTER TABLE planes ADD COLUMN indicaciones TEXT;

-- El registro de profesor pide la localidad de la agrupación
ALTER TABLE agrupaciones ADD COLUMN localidad TEXT;

-- "Nueva agrupación" del superadmin: email de la persona dueña invitada.
-- Se usa junto con codigo_dueno (un solo uso): el entrenador que se registra con ese email y ese código queda como dueño.
ALTER TABLE agrupaciones ADD COLUMN dueno_email TEXT;
CREATE INDEX idx_agrupaciones_dueno_email ON agrupaciones(dueno_email);
