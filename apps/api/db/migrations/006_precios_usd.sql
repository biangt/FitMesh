-- 006: precios de los planes en USD por mes, y tarifa mensual de cada cupo extra.
--  * precio: lo que paga la agrupación por mes por el plan.
--  * precio_cupo_extra: USD por mes por cada cupo extra (se cobra solo mientras el cupo está vigente).
-- Criterio: la tarifa por alumno baja en los planes grandes, y el cupo extra siempre cuesta más que un
-- alumno del plan, así conviene cambiar de plan cuando hace falta mucho más cupo de forma permanente.
ALTER TABLE planes_suscripcion ADD COLUMN precio_cupo_extra REAL NOT NULL DEFAULT 0;

UPDATE planes_suscripcion SET precio = 20, precio_cupo_extra = 1.00 WHERE max_alumnos = 30;
UPDATE planes_suscripcion SET precio = 45, precio_cupo_extra = 0.75 WHERE max_alumnos = 80;
UPDATE planes_suscripcion SET precio = 75, precio_cupo_extra = 0.60 WHERE max_alumnos = 150;
