# Decisiones de diseño

El detalle de negocio y producto está en [`negocio.md`](negocio.md). Acá van las decisiones que se sumaron después:

## 28/11/2026
- **Período de gracia:** 7 días por defecto (`agrupaciones.dias_gracia`, configurable). En gracia todo sigue funcionando y se muestra un aviso; solo `suspendida` bloquea (403).
- **Registro de pagos propios** (sin pasarela de pago), en períodos mensuales:
  - `pagos_agrupacion`: lo que paga una agrupación a FitMesh. Lo carga el superadmin.
  - `pagos_alumno`: lo que paga un alumno a su entrenador. Lo carga el entrenador y se vincula con su cuota al día / vencida.
- **Agrupaciones creadas por el superadmin sin dueño:** nacen con un `codigo_dueno` de un solo uso. El primer entrenador que lo canjea queda como dueño y el código pasa a NULL.
- **Datos de salud** (`registros_medida`): solo los ven el alumno y su entrenador asignado. El dueño solo los ve si él mismo es el entrenador asignado.
- **Base de datos:** PostgreSQL (migrado desde SQLite; Neon en producción). Ver `docs/postgres.md`.
- **Estructura de planes:** cada sesión guarda `semana` y `dia_semana`, sin forzar 4 semanas × 5 días.
- **Agrupación creada por el superadmin:** se guarda además el **email de la persona dueña** (`dueno_email`) junto con el código de un solo uso.
- **Localidad** de la agrupación (`agrupaciones.localidad`) e **indicaciones generales** del plan (`planes.indicaciones`).
- **Hora de la sesión completada:** no se guarda; alcanza con la fecha.
