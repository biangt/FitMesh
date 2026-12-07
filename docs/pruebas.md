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
3. **Plantilla de plan:** entrar como profesor → pestaña Plantillas → Nueva → "+ Día", "+ Ejercicio" (ej.: Series, 6 series, 400 m, pausa 90 s) → "Copiar esta semana a… Todas" → Guardar. Recargar la página y reabrirla para comprobar que se guardó. `entrenador2@` puede verla pero no editarla (solo el creador o el dueño).
4. **Asignar un plan a un alumno:** como `entrenador@`, pestaña "Mis alumnos" → botón "Plan" de un alumno → elegir plantilla → "Crear plan" (queda en borrador) → ajustar lo que haga falta → elegir fecha de inicio → "Asignar plan". El plan queda asignado por 4 semanas desde esa fecha. Un alumno puede tener varios planes asignados siempre que sus fechas no se pisen: el que incluye a hoy está "En curso", los que empiezan después están "Programados" y los que ya pasaron quedan en "Anteriores", sin tocar nada. Al crear el siguiente, la fecha de inicio sugerida es el día después de que termina el último. "Finalizar plan" corta el plan en curso hoy y libera esas fechas. Al ajustar un plan activo no se pierde el seguimiento de los días que no se borran.
5. **Vista del alumno:** con un plan en curso (paso 4), entrar como `atleta@fitmesh.test` → "Mi plan" → tocar un día → "Finalizar entrenamiento" → "La hice" o "No pude" + comentario → "Guardar". Revisar la pestaña "Historial" y cargar un peso en "Mis datos". Para verlo como en un celular: F12 → ícono de dispositivo móvil.
6b. **Perfil del alumno:** como `atleta@`, pestaña "Mis datos" → cargar fecha de nacimiento (se ve la edad), altura, alimentación (botones) y patologías → "Guardar perfil". Después, como `entrenador@`, "Ficha" de ese alumno muestra edad, altura, alimentación y patologías. `entrenador2@` recibe 404.
6. **Ficha y seguimiento (profe):** como `entrenador@`, en "Mis alumnos" tocar "Ficha" de un alumno: peso, altura, cuota, comentario de salud, evolución del peso y sesiones con comentarios. La pestaña "Seguimiento" junta lo que marcaron todos sus alumnos. Los datos de salud los ve solo el profe asignado: probar con `entrenador2@` que no puede abrir esa ficha.
7. **Registro de dueño:** ver código `DUEN-DEM2` arriba.
8. **Superadmin:** entrar como `admin@fitmesh.test` → lista de agrupaciones. Probar: "+ Nueva agrupación" (muestra los dos códigos), Suspender/Reactivar, Renovar, Cambiar plan y Cupos extra (el límite de alumnos suma los extras vigentes).
10. **Ficha con gráfico y meses (profe):** en la ficha de un alumno con pesos cargados en varios meses se ve el gráfico de promedio mensual (meses abajo, kg a la izquierda) y el historial de sesiones agrupado por mes (el más reciente abierto, los demás se abren al tocarlos). La pestaña "Seguimiento" también agrupa por mes.
11. **Precios y total (superadmin):** el panel muestra el total por mes (planes + cupos extra de las agrupaciones no suspendidas), el total de cada agrupación y, al cargar cupos extra, el monto sugerido. Valores en `docs/precios.md`.
12. **Pestañas del profe:** desde la ficha de un alumno, tocar "Sin asignar" (o cualquier pestaña) cambia directo; tocar la pestaña activa vuelve a su pantalla principal.
13. **Agrupación suspendida:** como `admin@`, "Suspender" a Runners Demo. Entrá como `entrenador@` o `atleta@`: te lleva a la pantalla "Agrupación suspendida" (la API responde 403 con `codigo: AGRUPACION_SUSPENDIDA`). "Reactivar" y "Volver a probar" te devuelve a tu panel. Si estaba con la sesión abierta, al próxima acción también te manda a esa pantalla.
14. **Vencimiento y gracia:** con "Renovar" ponele a una agrupación una fecha pasada: hasta 7 días después sigue funcionando y el profe ve un aviso naranja con la fecha límite; pasada la gracia queda suspendida sola.
15. **Cupo:** si la agrupación está al límite (plan + extras vigentes), aprobar un alumno nuevo devuelve 409 "alcanzó su límite"; al sumar un cupo extra se puede aprobar.
16. **Buscadores:** hay caja de búsqueda (sin distinguir mayúsculas ni tildes; con varias palabras deben aparecer todas) en: superadmin (nombre, localidad, dueño, email, códigos y plan, más filtro por estado), Mis alumnos y Sin asignar (nombre, email, plan), Plantillas (nombre, creador), Ejercicios (nombre, descripción, categoría), Seguimiento (alumno, plan, sesión, comentario), Solicitudes, la ficha del alumno (sus sesiones y comentarios) y el Historial del alumno (mes, sesión, comentario). Al buscar en sesiones se abren todos los meses con resultados.
17. **PWA (app instalable):** ver `docs/pwa.md`. Resumen: `npm run build -w apps/web` y `npm run preview -w apps/web` (con la API corriendo), abrir `http://localhost:4173`, entrar como `atleta@`, recargar y en F12 → Application revisar *Manifest* y *Service Workers*. Probar "Offline" y recargar: abre con el último plan y muestra el aviso naranja. Al cerrar sesión se borran los datos guardados.
9. **Perfil en modo lectura:** como `atleta@`, después de guardar "Mi perfil" se ve fijo con el botón "Editar mis datos" (y "Cancelar" descarta los cambios).

### Recorrido 18 · Mails
1. En `apps/api/.env` no pongas nada (modo `consola`). Corré `npm run migrate` y reiniciá la API.
2. Entrá como `entrenador@fitmesh.test`, tomá un alumno sin asignar, marcá su cuota como vencida y asignale un plan: en la consola de la API aparecen líneas `[mail simulado] ...`.
3. Entrá como `admin@fitmesh.test`, pestaña **Mails**: ves cada aviso con buscador; tocá uno para leer el texto.
4. Probá suspender/reactivar una agrupación y registrar un alumno nuevo con `RUNNERS-DEMO` (aprobarlo o rechazarlo genera mails).

### Recorrido 19 · Cuenta creada y avisos automáticos
1. Corré `npm run migrate` (aplica la 008) y reiniciá la API.
2. Registrá una cuenta nueva: en la consola de la API aparece `[mail simulado] cuenta_creada` y en Mails (superadmin) ves el texto.
3. Entrá como superadmin → Mails → **Revisar avisos ahora**. Si hay agrupaciones por vencer, en gracia, planes que terminan en 7 días o cupos llenos, se generan los avisos. Apretarlo de nuevo no repite los mismos.
4. Para probar un vencimiento: en Agrupaciones, renová una con fecha de dentro de 5 días y volvé a revisar avisos.

### Recorrido 20 · Contraseñas y recuperación
1. Corré `npm run migrate` (aplica la 009) y reiniciá la API.
2. En **Crear cuenta** escribí una contraseña débil (`abc`): ves la lista de requisitos y el botón queda deshabilitado. Con `Test1234!` repetida igual, se habilita. Si las dos no coinciden, aparece el aviso.
3. En **Iniciar sesión** tocá "¿Olvidaste tu contraseña?", escribí un email con cuenta y revisá tu correo (y el spam).
4. Abrí el link, elegí una contraseña nueva (dos veces) y entrá con ella. Te llega otro mail avisando el cambio. Usar el mismo link de nuevo da error.
5. Cortá internet (o poné la pestaña en modo sin conexión en F12 → Network): aparece la franja naranja "Sin conexión".
Nota: los usuarios demo (`test1234`) siguen entrando, pero las cuentas nuevas deben cumplir las reglas.

### Recorrido 21 · Progreso del plan
1. Como `entrenador@fitmesh.test`, asignale un plan en curso a un alumno (fecha de inicio de hoy o anterior).
2. Como el alumno, marcá una sesión como "hecha": en **Mi plan** aparece "25% completado" (o lo que corresponda) con una barra y "1 de 4 sesiones".
3. Como profesor: el porcentaje se ve en **Mis alumnos** (barra chica), en la **Ficha** y en **Planes del alumno** (también en los planes terminados).
4. El progreso es un dato aparte del estado: el plan sigue "en curso". Los días de descanso no cuentan y las sesiones "omitidas" no suman, pero se informan.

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
npm run migrate      # aplica las migraciones de la base (carpeta apps/api/db/migrations; una base vieja se actualiza sola, sin perder datos)
npm run seed         # carga los datos demo (solo sobre una base VACÍA)
```

### Reiniciar la base de datos de cero

```powershell
# 1) Frená la API (Ctrl+C)
# Borrar y recrear la base (en psql): DROP DATABASE fitmesh; CREATE DATABASE fitmesh;
# (en Neon: borrá las tablas desde su SQL Editor o creá otra rama/base)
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
| `GET/POST /api/agrupaciones` | superadmin | Listar (con plan, cupos, estado y códigos) / crear agrupaciones |
| `GET /api/agrupaciones/planes` | superadmin | Planes de suscripción disponibles |
| `POST /api/agrupaciones/:id/suspender` / `reactivar` | superadmin | Suspensión manual (se respeta siempre) / volver a activa |
| `POST /api/agrupaciones/:id/renovar` | superadmin | `{venceEl}` nueva fecha de vencimiento |
| `POST /api/agrupaciones/:id/plan` | superadmin | `{planId}` cambia el plan y lo deja en el historial |
| `POST /api/agrupaciones/:id/cupos` | superadmin | `{cantidad, hasta, desde?, monto?, nota?}` cupo extra con vigencia |
| `GET /api/agrupaciones/:id/historial` | superadmin | Cupos extra y cambios de plan |

Las rutas de profes y alumnos (`/alumnos`, `/plantillas`, `/planes`, `/ejercicios`, `/mi`) responden 403 `AGRUPACION_SUSPENDIDA` si su agrupación está suspendida (a mano o por vencimiento + gracia). `/auth/login` y `/auth/me` siguen andando e incluyen `membresia.agrupacionEstado` (`activa`, `en_gracia` o `suspendida`) y `graciaHasta`.
| `POST /api/membresias/solicitar` | alumno/profesor | Pedir ingreso con `{codigo}` |
| `DELETE /api/membresias/mia` | con sesión | Cancelar la solicitud pendiente |
| `GET /api/membresias/pendientes` | dueño | Solicitudes por resolver |
| `POST /api/membresias/:id/aprobar` / `rechazar` | dueño | Resolver una solicitud (`{asignarmela}` para alumnos) |
| `GET /api/alumnos?vista=sin-asignar` | profesor | Panel general (sin `vista`: "Mis alumnos") |
| `POST /api/alumnos/:id/asignarme` / `soltar` / `cuota` | profesor | Asignarse, desvincular (`soltar`), marcar cuota |
| `GET /api/ejercicios` | profesor | Biblioteca de ejercicios (la primera vez se carga la inicial de running) |
| `POST /api/ejercicios` | profesor | Crear ejercicio `{nombre, categoria, descripcion}` (categoría: correr, complementario, fuerza) |
| `DELETE /api/ejercicios/:id` | profesor | Archivar un ejercicio |
| `GET/POST /api/plantillas` | profesor | Listar plantillas de la agrupación / crear una vacía `{nombre}` |
| `GET /api/plantillas/:id` | profesor | Plantilla completa: 4 semanas → días → bloques |
| `PUT /api/plantillas/:id` | creador o dueño | Guarda todo el contenido de una vez `{nombre, indicaciones, semanas}` |
| `DELETE /api/plantillas/:id` | creador o dueño | Elimina la plantilla (los planes ya asignados quedan) |
| `GET /api/planes/alumno/:alumnoId` | profesor del alumno | Planes del alumno (`situacion`: borrador, programado, en_curso, terminado) + `sugerenciaInicio` |
| `POST /api/planes/alumno/:alumnoId` | profesor del alumno | Copia una plantilla `{plantillaId}` como borrador para ese alumno |
| `GET/PUT /api/planes/:id` | profesor del alumno | Ver / ajustar el plan individual (mismo formato que una plantilla) |
| `POST /api/planes/:id/activar` | profesor del alumno | "Asignar plan" `{fechaInicio: "AAAA-MM-DD"}`: queda activo por 4 semanas |
| `GET /api/mi/plan` | alumno | Su plan de hoy (en curso o el próximo programado): semanas, días, bloques y estado de cada sesión |
| `POST /api/mi/sesiones/:id` | alumno | Marcar una sesión `{estado: 'hecha' \| 'omitida', comentario}` (se puede cambiar después) |
| `GET /api/mi/historial` | alumno | Sus sesiones marcadas, de la más nueva a la más vieja |
| `GET/POST /api/mi/medidas` | alumno | Registros de peso y comentario de salud `{pesoKg, comentarioSalud}`; devuelve `{registros}` (dato sensible: solo él y su profe asignado) |
| `GET/PUT /api/mi/perfil` | alumno | Perfil `{fechaNac, alturaCm, alimentacion, patologias}`; devuelve también `edad` (se calcula, no se guarda) |
| `GET /api/alumnos/:id/ficha` | profe asignado | Ficha del alumno: datos, edad, altura, alimentación, patologías, peso, salud, plan y sesiones con comentarios. Otro profe o el dueño reciben 404 |
| `GET /api/alumnos/seguimiento` | profesor | Últimas sesiones marcadas por sus alumnos (`?soloComentarios=1` filtra) |
| `POST /api/planes/:id/finalizar` / `cancelar` | profesor del alumno | Terminar un plan activo / descartar un borrador o cancelar un plan activo |

## Después de actualizar el código

Cuando se agrega una migración nueva (por ejemplo `003_planes_running.sql`), correr `npm run migrate` con la API detenida (ver `docs/migraciones.md`: desde ahora hay un esquema definitivo y las migraciones viejas están en `db/migraciones_historial`). Si ves `no such column: altura_cm` (o `alimentacion`), es que falta correr `npm run migrate`. No hace falta reiniciar la base: las migraciones se aplican solas en orden.

## Errores frecuentes

- **"La API no reconoce esta acción" / "Algo salió mal" tras actualizar el código**: la API sigue corriendo con el código viejo. Detenela con Ctrl+C y volvé a iniciarla (`npm run api`).
- **`'vite' is not recognized`**: falta `npm install`.
- **Pantalla en blanco o 401 raro**: borrá la sesión guardada en el navegador (F12 → Application → Local Storage → `fitmesh_sesion`) o cerrá sesión.
- **`UNIQUE constraint failed: usuarios.email` al hacer seed**: la base ya tenía datos; reiniciarla (ver arriba).

## Recorrido 22 — Preparación para producción
1. `NODE_ENV=production` sin `JWT_SECRET` → la API no arranca y explica cómo generar uno.
2. Con `JWT_SECRET` válido y `apps/web/dist` compilado: `/login` devuelve la web, `/sw.js` sale con `no-cache`, `/api/inexistente` devuelve JSON 404.
3. `npm run crear-superadmin -- "Nombre" mail@x.com`: con contraseña débil o distintas → rechaza; con una válida → crea el usuario, y el login funciona.
4. `npm run backup` → crea `db/backups/fitmesh-<fecha>.sql`; tras más de 14 borra los más viejos.

## Recorrido 23 — Migración a PostgreSQL
Requisito: `DATABASE_URL` en `apps/api/.env` (ver `docs/postgres.md`) y `npm install` hecho (instala `pg`).
1. `npm run migrate` → "Migración aplicada: 001_esquema_inicial.sql". Si lo repetís: no aplica nada nuevo.
2. `npm run seed` → "Seed cargado." (en una base vacía). Los usuarios demo siguen con clave `test1234`.
3. `npm run api` y repetir los recorridos 1 a 22: todo debe comportarse igual que con SQLite (login, agrupaciones, solicitudes, ejercicios, plantillas, planes, seguimiento, mails, avisos).
4. Registrarse con un mail ya usado → "Ya existe un usuario con ese email" (409), no un error 500.
5. `npm test` → 1 prueba pasa. `npm run backup` → crea un `.sql` (necesita `pg_dump`; si no está instalado, avisa).

## Recorrido 24 — Ojito para ver la contraseña
1. En **Iniciar sesión**, escribí una contraseña: a la derecha del campo hay un ojito. Al tocarlo la clave se ve en texto y el ícono pasa a "ojo tachado"; al tocarlo de nuevo se vuelve a ocultar.
2. En **Crear cuenta** y en **Restablecer contraseña** hay un ojito en cada uno de los dos campos (contraseña y repetición), independientes entre sí.
3. El ojito no envía el formulario ni roba el foco de forma rara: se puede tocar con el mouse o con Tab + Enter, y tiene hover como el resto de los botones.
4. Con lector de pantalla o al pasar el mouse, el botón dice "Mostrar contraseña" / "Ocultar contraseña".

## Recorrido 25 — Mails por Brevo
Requisito: cuenta de Brevo con remitente verificado y `MAIL_MODE=brevo`, `BREVO_API_KEY` y `MAIL_FROM` en `apps/api/.env`; reiniciar la API (Ctrl+C y `npm run api`, el `.env` no se recarga solo).
1. "¿Olvidaste tu contraseña?" con un mail registrado → llega el mail (revisar spam). En la pestaña Mails del superadmin figura como `enviado`.
2. Poner una clave de API incorrecta y repetir → la acción responde igual (no se rompe), el mail queda como `error` con "Brevo respondió 401" y la terminal muestra `[mail error]`.
3. Con `MAIL_MODE=consola` → no se envía nada y la terminal muestra `[mail simulado]`.

## Recorrido 26 — Chequeo de producción (antes de Render)
Se prueba con `NODE_ENV=production`, una base PostgreSQL vacía y `npm run build` hecho.
1. Sin `JWT_SECRET` (o con el de ejemplo, o de menos de 32 caracteres) la API no arranca y explica cómo generarlo.
2. Sin `DATABASE_URL` en producción la API no arranca.
3. `npm run migrate` crea el esquema; `npm run crear-superadmin -- "Nombre" mail` crea el primer superadmin (pide la contraseña en una terminal real).
4. La API sirve la web: `/` y `/login` devuelven la página; `/api/inexistente` devuelve JSON 404; `/api/health` responde `{ ok: true }` sin tocar la base (sirve para los pings).
5. `sw.js` e `index.html` salen con `no-cache`; los archivos de `/assets` con caché de un año.
6. Login del superadmin y "Olvidé mi contraseña" funcionan; el link del mail usa `APP_URL`.

## Recorrido 27 — Pestañas del profesor en el celu
1. Abrí el panel del profesor (dueño: 6 pestañas) en una pantalla angosta (celular o F12 → modo celular, ~390 px).
2. Todas las pestañas mantienen el texto en una sola línea; la barra se desliza de costado con el dedo y no se ve la barra de scroll.
3. Al tocar una pestaña que quedó cortada, la barra la centra sola (por ejemplo "Solicitudes").
4. En pantalla ancha (computadora) las pestañas ocupan todo el ancho y no hay desplazamiento. "Cerrar sesión" no se parte en dos líneas.

## 28. Test completo de la rama `desarrollo` (2026-12-07)
- API de punta a punta con base limpia: ~80 chequeos (login/validaciones de contraseña, superadmin y agrupaciones, dueño con código, solicitudes, alumnos, ejercicios, plantillas, planes, vista del alumno, mails). Todo OK.
- Interfaz (celu 390px y escritorio, profe/atleta/admin): sin scroll horizontal ni errores de consola. Build de producción OK. `npm test` OK.
- Bug encontrado y corregido: un id no numérico en la URL (ej. `/api/membresias/abc/aprobar`) daba 500 con el mensaje crudo de Postgres. Ahora responde 400 "Dato inválido en el pedido" y los errores 500 ya no muestran detalles internos. Archivo: `apps/api/src/middlewares/errorHandler.js`.

## 29. Correcciones del testing manual de Abi (2026-12-07)
Hallazgos del documento "testing Abi 7 diciembre" (probados sobre `master`), corregidos en `desarrollo`. Probado con base limpia (migraciones 001+002): 38 chequeos de API nuevos + interfaz en celu y escritorio con Playwright.
- **Bug 01** (redirige a /atleta): no es un fallo. `/` va a `/login` y el login redirige solo si hay una sesión guardada en el navegador (localStorage) de una prueba anterior. Para probar desde cero: cerrar sesión o borrar el almacenamiento del sitio.
- **Bug 02** (código de dueño): ahora se puede usar desde una cuenta ya creada. Unirme → "Tengo un código de dueño" (solo cuentas de profesor; el email debe coincidir con el que dio de alta el superadmin). Si pegan un código de dueño donde va el de invitación, el mensaje les explica qué hacer. API: `POST /api/membresias/dueno`.
- **Bug 03** (cancelar solicitud aprobada): la API responde 409 "Tu solicitud ya fue resuelta" (antes 404 mudo) y la pantalla se pone al día sola; además la pantalla de solicitud pendiente consulta cada 10 s y avanza cuando el dueño aprueba.
- **Bug 04**: el aviso "Creada: …" del superadmin va arriba, fuera del formulario, con botón Cerrar.
- **Bugs 05 y 06**: los `window.confirm` del navegador se reemplazaron por una ventana propia (`components/Confirmar.jsx`): copiar semana, eliminar plantilla, finalizar plan, descartar borrador y cancelar plan programado. Se cierra con Cancelar, Escape o tocando afuera.
- **Bug 07**: altura mínima 50 cm (antes 100), en la API y en la base (migración 002).
- **Bug 08**: los cuadros de texto de varias líneas tienen borde redondeado fijo (`estiloTextarea`), ya no se deforma al estirar.
- **Mejora 01**: la lista de solicitudes del dueño se actualiza sola cada 20 s (solo con la pestaña visible).
- **Mejora 02**: la barra del alumno muestra "Tu profe: …" (o "Todavía no tenés profe asignado") y se actualiza sola.
- **Mejora 03**: si el nuevo plan se cruza con otro, una ventana ofrece: empezar cuando termine el actual, o finalizar/cancelar el actual y empezar el nuevo. Además hay un aviso previo en "Nuevo plan".
- **Mejora 04**: archivar alumnos. Botón "Archivar" (Mis alumnos y Sin asignar) y pestaña "Archivados" con "Desarchivar". Los archivados no ocupan cupo (ni para aprobar, ni en el tablero del superadmin, ni en los avisos), no se borran y conservan su historial. Desarchivar necesita un cupo libre. Pueden archivar: su profe, cualquier profe si está sin asignar, o el dueño; desarchivar: cualquier profe de la agrupación.
- **Antes de mezclar a `master`:** correr `npm run migrate` contra `fitmesh-prod` (migración 002; no toca datos).
