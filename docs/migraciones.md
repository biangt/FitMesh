# Migraciones de la base de datos

Una **migración** es un archivo `.sql` que cambia la estructura de la base (crear tablas, agregar columnas). `npm run migrate` las aplica en orden y anota en la tabla `_migraciones` cuáles ya corrieron, así nunca se repite una.

## Qué hizo cada una (historial del desarrollo)
Los archivos originales quedan en `apps/api/db/migraciones_historial/`.

| # | Archivo | Qué hizo | Por qué |
|---|---|---|---|
| 001 | `001_init.sql` | Creó la base completa: usuarios, planes de suscripción, agrupaciones, cupos extra, cambios de plan, membresías, alumnos, historial de profesores, registros de peso, ejercicios, planes y sesiones, seguimiento. También `pagos_agrupacion` y `pagos_alumno`. | Punto de partida (pantallas y reglas de negocio iniciales). |
| 002 | `002_ajustes_pantallas.sql` | Agregó `indicaciones` a los planes, `localidad` y `dueno_email` a las agrupaciones. | Lo pidieron las pantallas: cuadro de indicaciones, localidad al registrarse, "nueva agrupación" con email del dueño. |
| 003 | `003_planes_running.sql` | Rehízo `plan_sesiones`, `sesion_ejercicios` y `sesiones_realizadas` (siempre 4 semanas, 1 a 7 "Día N", descanso, cantidad + unidad min/km/m, intensidad). Agregó `categoria` y `activo` a los ejercicios. | La app pasó a ser de running. Esas tablas no tenían datos, por eso se pudieron borrar y rehacer. |
| 004 | `004_altura_alumno.sql` | Agregó `altura_cm` a `alumnos`. | El alumno carga su altura. |
| 005 | `005_perfil_alumno.sql` | Agregó `alimentacion` y `patologias` a `alumnos`. | Perfil del alumno (vegetariano, celíaco, etc.). |
| 006 | `006_precios_usd.sql` | Agregó `precio_cupo_extra` a los planes de suscripción y actualizó precios en USD. | Panel del superadmin: total mensual = plan + cupos extra. |
| 007 | `007_mails.sql` | Creó `mails_enviados`. | Registro de mails para el superadmin. |
| 008 | `008_avisos.sql` | Creó `avisos_enviados`. | Que cada aviso automático salga una sola vez. |
| 009 | `009_recuperar_password.sql` | Creó `reset_passwords`. | "Olvidé mi contraseña". |

**Cómo pasamos de una a otra:** cada migración se aplicaba sobre la anterior sin borrar datos (casi todas con `ALTER TABLE ... ADD COLUMN`; solo la 003 rehízo tablas, porque estaban vacías).

## El esquema definitivo
`apps/api/db/migrations/001_esquema_inicial.sql` es el resultado de aplicar las 9 migraciones, ya ordenado y comentado. Lo comprobé así: armé una base con las 9 migraciones y otra con el esquema definitivo, y comparé columnas, tipos, valores por defecto, claves foráneas, índices y restricciones de cada tabla. No hay ninguna diferencia, salvo lo que se quitó a propósito.

**Qué cambió respecto de la suma de las 9:**
- **Se quitaron** `pagos_agrupacion` y `pagos_alumno`: nunca se usaron (la app no gestiona pagos).
- **Se agregaron los 3 planes de suscripción** (Básico 30 alumnos / USD 20, Medio 80 / USD 45, Grande 150 / USD 75, con cupo extra de 1,00 / 0,75 / 0,60). Producción los necesita para poder crear agrupaciones, y antes los cargaba solo el seed de desarrollo.
- Las columnas agregadas con `ALTER TABLE` ahora están dentro de su `CREATE TABLE`.

## Cómo se usa
- **Producción / base nueva:** `npm run migrate`. Crea todo desde el esquema definitivo. No correr el seed.
- **Desarrollo, base nueva:** `npm run migrate` y después `npm run seed` (el seed ya no crea los planes: los trae la migración).
- **Una base que ya existía** (la que venías usando): `npm run migrate` detecta que es antigua, le aplica las migraciones viejas que le falten (por ejemplo, si no estaba al día) y anota el esquema definitivo como ya aplicado, **sin tocar tus datos**. Verificado con una base completa y con una a medias (hasta la 006). Esa base conserva las dos tablas de pagos sin uso; no molestan.
- **Migraciones futuras:** archivos nuevos en `db/migrations/` numerados `002_...`, `003_...`.

## Borrar las anteriores
Las 9 migraciones viejas ya están separadas en `apps/api/db/migraciones_historial/`, fuera de las que corren. Esa carpeta se puede borrar cuando **todas las bases de desarrollo del equipo** estén actualizadas (cada integrante tiene que haber corrido `npm run migrate` una vez con este código). Si alguien con una base antigua corre `migrate` sin la carpeta, la herramienta se detiene con un mensaje y no rompe nada: en ese caso alcanza con reiniciar su base (ver `docs/pruebas.md`). En producción nunca se necesita esa carpeta.
