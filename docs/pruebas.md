# Guía de pruebas de FitMesh

Datos **de prueba** (no son reales). Este documento se va actualizando a medida que se agregan funciones.

## Usuarios demo (después de `npm run seed`)

Todos usan la contraseña **`test1234`**.

| Email | Rol | Situación |
|---|---|---|
| `admin@fitmesh.test` | superadmin | Equipo FitMesh. Entra a `/superadmin` |
| `entrenador@fitmesh.test` | profesor (**dueño**) | Dueño de "Runners Demo". Ve la pestaña Solicitudes |
| `entrenador2@fitmesh.test` | profesor | Miembro de "Runners Demo", no es dueño |
| `atleta@fitmesh.test` | alumno | Asignado a `entrenador@` |
| `atleta2@fitmesh.test` | alumno | **Sin asignar** (panel general) |

## Códigos de prueba

| Código | Para qué sirve |
|---|---|
| `RUNNERS-DEMO` | Código de invitación de "Runners Demo". Un alumno o profesor nuevo lo usa en "Unirme a una agrupación" |
| `CLUB-SIN-DUENO` | Código de invitación de "Club Sin Dueño" |
| `DUEN-DEM2` | Código de **dueño** de "Club Sin Dueño" (un solo uso). Se usa en "Crear cuenta → Soy profesor → Tengo código de dueño", con el email **`dueno@fitmesh.test`** |

El código de dueño se gasta al usarlo. Para volver a probarlo, reiniciá la base (ver abajo).

## Recorridos de prueba

1. **Alumno nuevo:** Crear cuenta (alumno) → Unirme con `RUNNERS-DEMO` → queda pendiente → entrar como `entrenador@` en otra ventana (incógnito) → Solicitudes → Aprobar → el alumno toca "Actualizar" y pasa a su panel.
2. **Asignarse un alumno:** entrar como `entrenador2@` → pestaña "Sin asignar" → "Asignármelo" → pestaña "Mis alumnos" → cuota / Desvincular.
3. **Registro de dueño:** ver código `DUEN-DEM2` arriba.

## Puertos

| Qué | Dirección |
|---|---|
| API (Express) | http://localhost:3000 (prueba: http://localhost:3000/api/health) |
| Front (Vite) | http://localhost:5173 |

El front reenvía todo lo que empieza con `/api` a la API (proxy de Vite).

## Comandos importantes (desde `C:\Programacion Web\FitMesh`)

```powershell
npm install          # instala todo (la primera vez, o cuando cambia un package.json)
npm run api          # levanta la API (se reinicia sola al guardar). Si se agregan rutas, a veces conviene Ctrl+C y volver a correr
npm run web          # levanta el front
npm run migrate      # aplica las migraciones de la base (carpeta apps/api/db/migrations)
npm run seed         # carga los datos demo (solo sobre una base VACÍA)
```

### Reiniciar la base de datos de cero

```powershell
# 1) Frená la API (Ctrl+C)
Remove-Item apps\api\db\fitmesh.sqlite* -Force
npm run migrate
npm run seed
```

### Si `npm install` falla o queda a medias

```powershell
Remove-Item -Recurse -Force node_modules
npm install
```

## Probar la API a mano (PowerShell)

Para evitar que los acentos se rompan, usar siempre `charset=utf-8`:

```powershell
$h = 'application/json; charset=utf-8'

# Login
$r = Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/auth/login -ContentType $h `
  -Body '{"email":"admin@fitmesh.test","password":"test1234"}'
$token = $r.token

# ¿Quién soy? (ver el objeto completo)
Invoke-RestMethod -Uri http://localhost:3000/api/auth/me -Headers @{ Authorization = "Bearer $token" } |
  ConvertTo-Json -Depth 5

# Crear una agrupación (solo superadmin; planId 1=Básico, 2=Medio, 3=Grande)
$body = '{"nombre":"Club Prueba","localidad":"Villa Mercedes","duenoEmail":"yo@mail.com","planId":1,"venceEl":"2027-01-31"}'
Invoke-RestMethod -Method Post -Uri http://localhost:3000/api/agrupaciones -ContentType $h `
  -Headers @{ Authorization = "Bearer $token" } -Body $body | ConvertTo-Json -Depth 5
```

La respuesta trae `codigoInvitacion` (para alumnos y profesores) y `codigoDueno` (para quien será dueño).

## Rutas de la API por ahora

| Método y ruta | Quién | Qué hace |
|---|---|---|
| `POST /api/auth/register` | público | Crea cuenta (con `codigoDueno` opcional para el dueño) |
| `POST /api/auth/login` | público | Devuelve token + usuario |
| `GET /api/auth/me` | con sesión | Datos del usuario y su membresía |
| `GET/POST /api/agrupaciones` | superadmin | Listar / crear agrupaciones |
| `POST /api/membresias/solicitar` | alumno/profesor | Pedir ingreso con `{codigo}` |
| `DELETE /api/membresias/mia` | con sesión | Cancelar la solicitud pendiente |
| `GET /api/membresias/pendientes` | dueño | Solicitudes por resolver |
| `POST /api/membresias/:id/aprobar` / `rechazar` | dueño | Resolver una solicitud (`{asignarmela}` para alumnos) |
| `GET /api/alumnos?vista=sin-asignar` | profesor | Panel general (sin `vista`: "Mis alumnos") |
| `POST /api/alumnos/:id/asignarme` / `soltar` / `cuota` | profesor | Asignarse, desvincular (`soltar`), marcar cuota |
| `GET /api/ejercicios` | profesor | Biblioteca de ejercicios (la primera vez se carga la inicial de running) |
| `POST /api/ejercicios` | profesor | Crear ejercicio `{nombre, categoria, descripcion}` (categoría: correr, complementario, fuerza) |
| `DELETE /api/ejercicios/:id` | profesor | Archivar un ejercicio |

## Después de actualizar el código

Cuando se agrega una migración nueva (por ejemplo `003_planes_running.sql`), correr `npm run migrate` con la API detenida. No hace falta reiniciar la base: las migraciones se aplican solas en orden.

## Errores frecuentes

- **`'vite' is not recognized`**: falta `npm install`.
- **Pantalla en blanco o 401 raro**: borrá la sesión guardada en el navegador (F12 → Application → Local Storage → `fitmesh_sesion`) o cerrá sesión.
- **`UNIQUE constraint failed: usuarios.email` al hacer seed**: la base ya tenía datos; reiniciarla (ver arriba).
