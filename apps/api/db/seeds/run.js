// Datos de prueba. Contraseña de TODOS los usuarios de prueba: "test1234"
// Se corre sobre una base recién migrada (si lo corrés dos veces, falla por emails repetidos).
const bcrypt = require('bcryptjs');
const db = require('../../src/config/db');

const hash = bcrypt.hashSync('test1234', 10);

db.transaction(() => {
  // --- Planes de suscripción (precios en USD por mes) ---
  // Precios en USD por mes (ver migración 006): plan y tarifa de cada cupo extra.
  const planes = db.prepare('INSERT INTO planes_suscripcion (nombre, max_alumnos, precio, precio_cupo_extra) VALUES (?, ?, ?, ?)');
  planes.run('Básico', 30, 20, 1.0);
  const medio = planes.run('Medio', 80, 45, 0.75).lastInsertRowid;
  planes.run('Grande', 150, 75, 0.6);

  // --- Usuarios ---
  const usuario = db.prepare(
    'INSERT INTO usuarios (nombre, email, password_hash, rol) VALUES (?, ?, ?, ?)'
  );
  const admin = usuario.run('Super Admin', 'admin@fitmesh.test', hash, 'superadmin').lastInsertRowid;
  const dueno = usuario.run('Entrenador Demo', 'entrenador@fitmesh.test', hash, 'entrenador').lastInsertRowid;
  const entrenador2 = usuario.run('Entrenadora Dos', 'entrenador2@fitmesh.test', hash, 'entrenador').lastInsertRowid;
  const atleta1 = usuario.run('Atleta Demo', 'atleta@fitmesh.test', hash, 'atleta').lastInsertRowid;
  const atleta2 = usuario.run('Atleta Sin Entrenador', 'atleta2@fitmesh.test', hash, 'atleta').lastInsertRowid;

  // --- Agrupación con dueño y miembros ---
  const agrupacion = db
    .prepare(
      `INSERT INTO agrupaciones (nombre, localidad, codigo_invitacion, plan_id, vence_el)
       VALUES ('Runners Demo', 'Villa Mercedes, San Luis', 'RUNNERS-DEMO', ?, date('now', '+1 month'))`
    )
    .run(medio).lastInsertRowid;

  const membresia = db.prepare(
    `INSERT INTO membresias (usuario_id, agrupacion_id, es_dueno, estado, resuelta_en, resuelta_por)
     VALUES (?, ?, ?, 'activa', datetime('now'), ?)`
  );
  membresia.run(dueno, agrupacion, 1, admin);
  membresia.run(entrenador2, agrupacion, 0, dueno);
  membresia.run(atleta1, agrupacion, 0, dueno);
  membresia.run(atleta2, agrupacion, 0, dueno);

  // --- Alumnos: uno con entrenador, otro en el panel general sin asignar ---
  const alumno = db.prepare('INSERT INTO alumnos (usuario_id, entrenador_id) VALUES (?, ?)');
  alumno.run(atleta1, dueno);
  alumno.run(atleta2, null);
  db.prepare('INSERT INTO historial_entrenador (alumno_id, entrenador_id) VALUES (?, ?)').run(atleta1, dueno);

  // --- Agrupación creada por el superadmin, todavía sin dueño (código de dueño de un solo uso) ---
  db.prepare(
    `INSERT INTO agrupaciones (nombre, codigo_invitacion, codigo_dueno, dueno_email, plan_id)
     VALUES ('Club Sin Dueño', 'CLUB-SIN-DUENO', 'DUEN-DEM2', 'dueno@fitmesh.test', 1)`
  ).run();
})();

console.log('Seed cargado.');
