# Modelo de datos

Definido en `apps/api/db/migrations/001_esquema_inicial.sql` (PostgreSQL): es el esquema definitivo, resumen de las 9 migraciones del desarrollo (ver `docs/migraciones.md`).

| Grupo | Tablas |
|---|---|
| Usuarios | `usuarios` (rol: superadmin / entrenador / atleta) |
| Comercial | `planes_suscripcion`, `agrupaciones`, `cupos_extra`, `cambios_plan_agrupacion` |
| Pertenencia | `membresias` (una vigente por usuario; estados: pendiente, activa, rechazada, cancelada, baja) |
| Alumnos | `alumnos`, `historial_entrenador`, `registros_medida` |
| Entrenamiento | `ejercicios`, `planes` (plantilla o copia por alumno), `plan_sesiones`, `sesion_ejercicios` |
| Seguimiento | `sesiones_realizadas` (pendiente / hecha / omitida + comentario) |

## Notas
- Un usuario tiene **una sola membresía vigente** (índice único parcial). Rechazadas, canceladas y bajas quedan como historial.
- Hay **un solo dueño activo** por agrupación (índice único parcial).
- `alumnos.entrenador_id` en NULL = alumno en el panel general, sin asignar.
- Un plan es plantilla (`es_plantilla = 1`, sin alumno) o copia asignada (`es_plantilla = 0`, con alumno). Al asignar una plantilla se copian sus sesiones y ejercicios.
- Una sesión sin fila en `sesiones_realizadas` se considera pendiente.
- Límite efectivo de alumnos = `planes_suscripcion.max_alumnos` + suma de `cupos_extra` vigentes.
- Las reglas que no se pueden expresar solo con SQL están listadas al final de `001_esquema_inicial.sql` y se validan en los services.

## Planes de running (migración 003)

- Un plan dura siempre **4 semanas** (`plan_sesiones.semana` entre 1 y 4). Cada semana tiene de 1 a 7 **días** (`dia`), mostrados como "Día 1", "Día 2"…; no dependen del día de la semana. Un día puede ser de descanso (`es_descanso`) y tener un título opcional.
- Cada ejercicio de un día (`sesion_ejercicios`) se mide con `cantidad` + `unidad` (`min`, `km`, `m`), `series`, `descanso_seg`, `intensidad` (texto libre) e `indicaciones`.
- `ejercicios`: biblioteca por agrupación con `categoria` (`correr`, `complementario`, `fuerza`) y baja lógica (`activo`). La carga inicial sale de `src/utils/ejerciciosBase.js`.


## Cambios de la migración 002 (2026-12-07)
- `alumnos.archivado_en` (NULL = activo) y `alumnos.archivado_por`: los archivados no cuentan para el cupo.
- `alumnos.altura_cm`: ahora entre 50 y 250 cm (antes 100 a 250).
