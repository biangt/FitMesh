# FitMesh · Decisiones de negocio y de producto

Documento de contexto para continuar el trabajo en otros chats. Reúne todo lo decidido hasta el 27/11/2026. El alcance final todavía no está confirmado: faltan las especificaciones reales de la materia.

## 1. Qué es FitMesh

- Plataforma que reemplaza la entrega manual de rutinas por WhatsApp.
- Los entrenadores crean, asignan y monitorean planes. Los atletas ven y completan sus rutinas.
- Es un proyecto grupal para otra materia. Además, la idea es venderlo a un entrenador que comercializa planificación.
- Nombre del proyecto: **FitMesh**.

## 2. Actores y roles

| Rol | Qué hace |
|---|---|
| **Superadmin** (equipo FitMesh) | Gestiona planes de suscripción, agrupaciones, cupos extra y estados de cuenta. |
| **Entrenador dueño** | El entrenador que crea una agrupación. Aprueba entrenadores y alumnos, y ve el panel general. |
| **Entrenador** | Atiende a sus alumnos desde su panel. |
| **Atleta / alumno** | Ve su plan, completa sesiones y comenta. |

- **No existe un rol separado de administrador de agrupación.** El entrenador que crea la agrupación cumple esa función.

## 3. Agrupaciones

- Una agrupación es un grupo de running o un equipo. Puede tener varios entrenadores, cada uno con sus propios alumnos.
- El servicio se puede vender a entrenadores de otros grupos.
- **Cada usuario (entrenador o alumno) pertenece a una sola agrupación.**
- Quien crea la agrupación queda como dueño.
- Los atletas eligen la agrupación a la que pertenecen al registrarse, o usan un código de invitación.

### Ingreso y aprobación

- Alumnos y entrenadores **piden ingreso**, y el dueño de la agrupación lo aprueba o lo rechaza.
- Al aprobar a un alumno, el dueño decide si **se lo asigna a sí mismo** o lo deja **sin asignar** en el panel general.
- La solicitud puede cancelarse mientras está pendiente.
- El código de invitación se comparte, pero cada pedido igual lo aprueba el dueño.

### Paneles

- **Panel general** de la agrupación: todos los alumnos, incluidos los que no tienen profesor.
- **Panel de cada entrenador**: solo sus alumnos.
- Los entrenadores **se asignan alumnos por su cuenta** desde el panel general.
- Cuando un alumno deja de entrenar con un entrenador, **vuelve al panel general sin asignar**. Su historial se conserva.
- Si se da de baja a un entrenador, sus alumnos quedan sin asignar.
- Un entrenador ve solo a sus alumnos. El dueño ve a todos los de la agrupación.

## 4. Modelo comercial (lo que cobra FitMesh)

- **No hay pasarela de pagos.** FitMesh no procesa cobros. Los pagos se acuerdan y se hacen por fuera.
- Se vende por **suscripción a agrupaciones, con planes según el máximo de alumnos** (ejemplos: hasta 30 y hasta 80).
- Ejemplo de catálogo que se mostró en las pantallas: Básico 30, Medio 80, Grande 150. Los precios son **referenciales**.
- **Estados de la agrupación:** `activa`, `en_gracia` y `suspendida`. También hay una **fecha de vencimiento**.
- Si la agrupación está suspendida, se bloquea el acceso (error 403).
- El superadmin puede **cambiar el plan** de una agrupación. El cambio rige desde ese día y queda en un historial.
- El superadmin puede **suspender el acceso** y dar de alta agrupaciones para clientes que todavía no se registraron.

### Cupos extra

- Los cupos extra se **manejan de forma personal**, desde el panel del superadmin.
- Ejemplo: sumar 5 cupos a una agrupación por un **monto acordado en privado**, con una fecha de vigencia.
- Se **revisan al mes siguiente**. Si ya no hacen falta, el límite vuelve al del plan.
- **Límite efectivo = máximo del plan + cupos extra vigentes.**
- Al vencer los extras, **nadie es dado de baja**. Si hay más alumnos que cupos, simplemente no se aprueban alumnos nuevos.
- Al llegar al límite, **no se puede aprobar a más alumnos**. Los entrenadores sí se pueden aprobar igual.
- El superadmin puede guardar una nota privada en cada cupo extra.

### Contabilidad propia

- No integran una plataforma de pago, pero quieren **llevar su propio registro**:
  - lo que les pagan los entrenadores o agrupaciones por el servicio;
  - por separado, los pagos entre atleta y entrenador.

## 5. Planes de entrenamiento y seguimiento

- Los planes funcionan como **plantillas reutilizables, más una copia ajustable por cada alumno**.
- Al asignar una plantilla se crea una copia individual para cada alumno.
- **Seguimiento = estado de la sesión + comentario.** Los estados son `pendiente`, `hecha` y `omitida`.
- Al completar una sesión, el alumno elige "La hice" o "No pude" y puede dejar un **comentario** para su entrenador. El comentario es opcional.
- El entrenador ve esas sesiones y comentarios en un **seguimiento**, que puede filtrar por "solo con comentarios".
- El alumno tiene su **historial** con estados y comentarios.
- La **cuota del alumno** la marca el entrenador a mano (`al día` o `vencida`).
- El alumno actualiza su peso y sus comentarios de salud.

## 6. Decisiones técnicas que afectan al negocio

- **Monorepo** con `apps/api` (Express, en capas) y un único `apps/web` para entrenador y atleta, con rutas por rol.
- **PWA solo para la parte del atleta.**
- Front end con **React + Vite**.
- Base de datos **SQLite** para empezar. El esquema de ejemplo se escribió para PostgreSQL.
- Carpeta local: `C:\Programacion Web\FitMesh`.
- Reglas que valida la API:
  - Al aprobar a un alumno, los alumnos activos deben ser menores que el límite efectivo.
  - El entrenador asignado debe pertenecer a la misma agrupación.
  - Toda consulta se filtra por agrupación, para aislar los datos entre agrupaciones.

## 7. Pantallas ya diseñadas

Están en `FitMesh_Pantallas.html` (27 de escritorio y 12 móviles), importable con html.to.design.

- **Acceso:** login y registro de alumno en 3 pasos, con elección de agrupación y pedido de ingreso. También hay un registro de profesor para crear una agrupación o unirse a una, y una pantalla de solicitud pendiente.
- **Entrenador:** panel general, aprobar solicitudes, asignarse alumnos, dejar de entrenar a un alumno, seguimiento con comentarios, equipo y plan, código de invitación, planes y plantillas.
- **Superadmin:** agrupaciones, planes de suscripción, cupos extra, cambio de plan.
- **Alumno:** unirse a una agrupación, mi plan, entrenamiento del día, completar sesión con comentario, historial y mis datos.

## 8. Pendiente o abierto

- Las especificaciones reales de la materia pueden cambiar el alcance.
- Figma: el archivo "FitMesh - Pantallas" quedó bloqueado por el límite del plan Starter. La sección del alumno móvil no se armó allí.
- No se definió cómo se registran los pagos propios (qué agrupación pagó qué mes y cuánto).