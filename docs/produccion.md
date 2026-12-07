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

## 6. Despliegue en Render + Neon (hecho el 2026-12-07)
Producción corre en **Render (plan gratis, región Virginia)** con la base en **Neon (proyecto `fitmesh-prod`, São Paulo)**. La API sirve también la web compilada (modo "todo junto"). URL: `https://fitmesh-yhsq.onrender.com`.

**Servicio en Render**
- Repo `biangt/FitMesh` (privado), rama `master`. Auto-Deploy: *On Commit* (cada push a `master` se publica solo).
- Build Command: `npm install --include=dev && npm run build` (el `--include=dev` es necesario: Vite y Tailwind son dependencias de desarrollo).
- Start Command: `npm run start`. Health Check Path: `/api/health` (no consulta la base).
- Variables de entorno (se cargan en el panel de Render, nunca en el repo): `NODE_ENV=production`, `NODE_VERSION=22`, `JWT_SECRET` (distinto al de desarrollo), `DATABASE_URL` (Neon pooled, sin `channel_binding`), `MAIL_MODE=brevo`, `MAIL_FROM`, `BREVO_API_KEY` (clave propia de producción), `TRUST_PROXY=1`, `APP_URL` (la URL real del servicio, para los links de los mails). `PORT` lo pone Render.

**Base de datos**
- Producción y desarrollo usan proyectos de Neon distintos. En producción **no se corre el seed**.
- Las migraciones nuevas se corren contra producción *antes* de publicar el código que las usa:
  `$env:DATABASE_URL = (Get-Clipboard) -replace '&channel_binding=require',''` → `npm run migrate` → `Remove-Item Env:DATABASE_URL` (PowerShell, en la raíz, con el string de Neon copiado).
- El primer superadmin se creó con `npm run crear-superadmin -- "Nombre" mail` apuntando a esa base.

**Que no se duerma**
- Render gratis apaga el servicio tras 15 min sin visitas. Un monitor de UptimeRobot lo visita cada 5 min y avisa por mail si se cae.

**Flujo de ramas**
- `master` = producción. El trabajo diario va en `desarrollo` (o ramas cortas) y se mezcla a `master` con un Pull Request.

**Si algo falla**
- `vite: not found` en el build → falta `--include=dev`. La API se cae al arrancar → falta `JWT_SECRET` (mínimo 32 caracteres) o `DATABASE_URL`. Mail que no llega → revisar los Logs de Render (`[mail error] Brevo respondió ...`) y *Transactional → Logs* en Brevo. Links de mail a otra dirección → `APP_URL` mal cargada.
