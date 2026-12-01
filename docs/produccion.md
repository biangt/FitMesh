# Preparación para producción

Qué se agregó para poder publicar FitMesh y cómo se usa. (El paso a paso de subida al servidor va aparte, según el hosting elegido.)

## 1. Variables de entorno (`apps/api/.env`)
| Variable | Para qué |
|---|---|
| `NODE_ENV=production` | Activa los controles de producción. |
| `JWT_SECRET` | **Obligatorio**, mínimo 32 caracteres. Si falta o es el de ejemplo, la API **no arranca**. Generar: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `APP_URL` | Dirección pública (los links de los mails). |
| `CORS_ORIGIN` | Solo si la web está en otro dominio que la API. |
| `TRUST_PROXY=1` | Si hay un proxy delante (nginx, Render, etc.). |
| `WEB_DIST` | Carpeta de la web compilada (por defecto `../web/dist`). |
| `DATABASE_URL` | **Obligatoria.** Dirección de la base PostgreSQL (Neon). Ver `docs/postgres.md`. |
| `MAIL_MODE=smtp` + `SMTP_*` | Envío real de mails (ver `docs/mails.md`). |

## 2. Modo "todo junto"
Si existe `apps/web/dist/index.html`, la API sirve también la web: mismo servidor, mismo dominio, sin CORS.
1. `npm run build` (compila la web).
2. `npm run start` (arranca la API, que ya entrega la web).
`/api/...` inexistente responde JSON 404; cualquier otra ruta devuelve la web (React Router). `sw.js` e `index.html` salen con `no-cache` para que las actualizaciones de la PWA lleguen.

## 3. Primer superadmin
El seed es solo para desarrollo. En producción: `npm run crear-superadmin -- "Nombre Apellido" mail@dominio.com`. La contraseña se pide por consola (oculta, dos veces, con la política de contraseñas). No queda guardada en ningún archivo.

## 4. Backups
`npm run backup` usa `pg_dump` (viene con PostgreSQL) y guarda un `.sql` en `apps/api/db/backups/`, conservando los últimos 14 (`BACKUP_KEEP`, `BACKUP_DIR`). Neon además permite restaurar a un momento anterior desde su panel. **Llevá copias fuera del servidor.**

## 5. Pendientes no bloqueantes
Correo transaccional en vez de Gmail, logo definitivo, contraseñas de los usuarios demo (no se cargan en producción).
