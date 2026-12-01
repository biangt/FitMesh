# PostgreSQL en FitMesh

## Por qué se migró
SQLite guarda la base en un archivo; los servidores gratuitos (Render) borran los archivos al reiniciar. PostgreSQL vive en un servicio aparte (Neon) y los datos se conservan.

## Qué cambió en el código
- `src/config/db.js`: adaptador con la misma forma que antes (`db.prepare(sql).get/all/run`, `db.transaction`), pero **asíncrono** (usa el paquete `pg`). Convierte los `?` en `$1, $2...` y agrega `RETURNING id` en los INSERT.
- Todo el acceso a datos es `async/await`: models, services, controllers, middlewares, seed y scripts. Si falta un `await`, la consulta devuelve una promesa en vez de datos.
- Las fechas siguen guardadas como texto UTC; las funciones SQL `ahora()` y `hoy('+1 month')` (creadas en la migración) reemplazan a `datetime('now')`/`date('now')`.
- Error de duplicado: ahora es el código `23505` (antes `SQLITE_CONSTRAINT`).
- `db/migrations/001_esquema_inicial.sql` es la versión Postgres; la de SQLite quedó en `db/historial_sqlite/`.
- `npm run backup` usa `pg_dump`.

## Variables
- `DATABASE_URL`: dirección de la base. Local: `postgres://postgres:CLAVE@localhost:5432/fitmesh`. Neon: la que da el panel (con `?sslmode=require`).
- `DATABASE_SSL=false`: solo para bases locales sin cifrado.

## Usar Neon (sin tarjeta)
1. Crear cuenta en neon.com e ingresar con GitHub o mail.
2. Crear un proyecto "fitmesh" (región más cercana, p. ej. São Paulo si aparece).
3. En el panel, **Connect** → copiar la *connection string* (contraseña incluida).
4. Pegarla en `apps/api/.env` como `DATABASE_URL=...`. No subirla a GitHub.
5. `npm install`, `npm run migrate`, `npm run seed` (solo para datos demo), `npm run api`.

## Usar PostgreSQL instalado en tu PC (opcional)
Instalar PostgreSQL 16 (postgresql.org/download/windows; recordá la clave del usuario `postgres`), crear la base con pgAdmin o `psql -U postgres -c "CREATE DATABASE fitmesh"` y poner la URL local en `.env`.

## Cuidados
- Neon free "duerme" tras 5 min sin uso: la primera consulta tarda ~1 s extra. Es normal.
- Los backups contienen datos de usuarios: no se suben al repositorio.
