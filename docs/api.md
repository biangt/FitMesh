# API REST

Prefijo: `/api`. Las rutas con 🔒 requieren el header `Authorization: Bearer <token>` (el token se obtiene en el login).
Los errores responden `{ "error": "mensaje" }` con el código HTTP correspondiente.

## Estado del servicio
| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/health` | Estado del servicio |

## Auth
| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/auth/register` | Crea una cuenta. Body: `nombre`, `email`, `password` (mín. 8), `rol` (`entrenador` o `atleta`), y opcional `codigoDueno`. Responde `201 { usuario }`. |
| POST | `/api/auth/login` | Body: `email`, `password`. Responde `{ token, usuario }`. `usuario.membresia` es `null` o `{ agrupacionId, esDueno, estado }` (`pendiente` o `activa`). |
| GET | `/api/auth/me` 🔒 | Devuelve el usuario dueño del token. |

**Registro como dueño:** un profesor con `codigoDueno` queda como dueño de la agrupación si el código y el email coinciden con los que cargó el superadmin. El código es de un solo uso y no distingue mayúsculas ni guion. Sin `codigoDueno`, la cuenta se crea sin agrupación.

## Agrupaciones (solo superadmin) 🔒
| Método | Ruta | Descripción |
|---|---|---|
| POST | `/api/agrupaciones` | Crea una agrupación. Body: `nombre`, `localidad` (opcional), `duenoEmail`, `planId`, `venceEl` (`AAAA-MM-DD`). Responde `201 { agrupacion }` con `codigoInvitacion` y `codigoDueno`. No puede haber dos con el mismo nombre **y** la misma localidad. |
| GET | `/api/agrupaciones` | Lista con plan, dueño (`null` si aún no canjeó el código), alumnos activos, cupos extra, límite efectivo y estado. |

El `estado` que se devuelve ya tiene en cuenta el vencimiento: pasado `venceEl` queda `en_gracia` durante `dias_gracia` (7 por defecto) y después `suspendida`.

---
Completar a medida que se definan las user stories (solicitudes de ingreso, planes, sesiones, seguimiento).
