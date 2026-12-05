# Mails de FitMesh

## Cómo funciona
- Cada mail sale de `apps/api/src/services/notificaciones.service.js` (todos los textos en un solo lugar, una función por caso).
- `mail.service.js` arma el mail con los colores de FitMesh y lo envía. Siempre lo guarda en la tabla `mails_enviados`.
- Un mail que falla **nunca** rompe la acción principal (aprobar, activar un plan, etc.).
- Los mails **no llevan datos de salud ni contraseñas**.
- El superadmin ve el registro en la pestaña **Mails** (`GET /api/mails`, solo superadmin).

## Modos (variable `MAIL_MODE` en `apps/api/.env`)
| Modo | Qué hace |
|---|---|
| `consola` (por defecto) | No envía nada. Guarda el mail como "simulado" y escribe una línea en la consola de la API. |
| `smtp` | Envía de verdad. Requiere `npm install nodemailer -w apps/api` y las variables `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM`, `APP_URL`. |

## Casos implementados (primer lote)
| # | Cuándo | A quién | Tipo |
|---|---|---|---|
| 1 | Alguien pide ingreso con el código | Dueño de la agrupación | `solicitud_nueva` |
| 2 | Se aprueba la solicitud | Quien la pidió | `solicitud_aprobada` |
| 3 | Se rechaza la solicitud | Quien la pidió | `solicitud_rechazada` |
| 4 | El superadmin crea la agrupación | Email del dueño (con sus códigos) | `agrupacion_creada` |
| 5 | Se asigna un plan (activo o programado) | Alumno | `plan_activado` |
| 6 | Se cancela (si no era borrador) o finaliza un plan | Alumno | `plan_cancelado` / `plan_finalizado` |
| 7 | Un profe toma al alumno, o se aprueba con "asignármelo" | Alumno | `alumno_asignado` |
| 8 | El profe suelta al alumno | Alumno | `alumno_desvinculado` |
| 9 | Cuota pasa de al día a vencida | Alumno | `cuota_vencida` |
| 10 | Agrupación suspendida / reactivada / renovada | Dueño | `agrupacion_*` |

## Al crear la cuenta
| 0 | Alguien se registra (alumno, profesor o dueño con código) | La misma persona | `cuenta_creada` |

## Segundo lote: avisos automáticos
Los hace `services/avisos.service.js`: corre solo 15 segundos después de iniciar la API y luego cada 6 horas. Cada aviso se manda **una sola vez** (tabla `avisos_enviados`, migración 008). El superadmin puede forzar la revisión con el botón **Revisar avisos ahora** de la pestaña Mails (`POST /api/mails/avisos`).

| # | Cuándo | A quién | Tipo |
|---|---|---|---|
| 11 | Faltan 7 días o 1 día para el vencimiento | Dueño | `vencimiento_proximo` |
| 12 | Venció y entró en período de gracia | Dueño | `agrupacion_en_gracia` |
| 12b | Terminó la gracia y se suspendió sola | Dueño | `agrupacion_suspendida_vencimiento` |
| 13 | Un plan termina en los próximos 7 días | Alumno y su profesor | `plan_por_terminar` / `_profe` |
| 14 | La agrupación llegó a su límite de alumnos | Dueño | `cupo_alcanzado` |

## Seguridad de la cuenta
| # | Cuándo | A quién | Tipo |
|---|---|---|---|
| 16 | Pide "¿Olvidaste tu contraseña?" | Dueño de la cuenta (link de 1 hora, de un solo uso) | `recuperar_contrasena` |
| 17 | Cambia la contraseña con ese link | Dueño de la cuenta | `contrasena_cambiada` |

El mail de recuperación lleva un link personal, por eso el registro del superadmin **no guarda su contenido**. La API responde siempre igual aunque el email no exista (para no revelar qué emails tienen cuenta), y acepta un pedido por minuto por cuenta. En la base solo se guarda el hash del token.

## Todavía pendiente
Recordatorio diario opcional de entrenamiento (necesita que el alumno lo active y elija horario).

## Qué NO se manda
Cada sesión completada, cada registro de peso, mensajes entre profe y alumno.

## Envío por Brevo (para producción en Render)
Render gratis **bloquea el SMTP** (puertos 25/465/587), así que Gmail por SMTP no funciona allá. El modo `brevo` envía por HTTPS (puerto 443) con la API de Brevo, que tiene plan gratis de 300 mails por día y no pide tarjeta.

Variables (`apps/api/.env` o variables de entorno de Render):
| Variable | Valor |
|---|---|
| `MAIL_MODE` | `brevo` |
| `BREVO_API_KEY` | clave de API creada en Brevo (empieza con `xkeysib-`). Es un secreto: no se sube a GitHub ni se pega en el chat. |
| `MAIL_FROM` | `FitMesh <tu-correo-verificado-en-brevo>` (el remitente tiene que estar verificado en Brevo) |

Cómo se prepara Brevo: crear cuenta en brevo.com → Senders, Domains & IPs → agregar y verificar el remitente (con el código que llega al mail) → SMTP & API → API Keys → crear clave.

Limitación sin dominio propio: Brevo cambia la parte del dominio del remitente por una suya (`brevosend.com`) porque Gmail no deja autenticar `@gmail.com`; los mails salen pero pueden caer en spam. Con un dominio propio autenticado (SPF/DKIM) salen con el remitente real.

Modos: `consola` (solo registra), `smtp` (nodemailer, sirve en la PC), `brevo` (HTTPS, sirve en Render). Un mail que falla queda como `error` en el registro del superadmin y nunca rompe la acción.
