/**
 * @fileoverview Datos de prueba. Contraseña de TODOS los usuarios de prueba: "test1234"
 * Se corre sobre una base recién migrada (si lo corrés dos veces, falla por emails repetidos).
 * SOLO para desarrollo: en producción no se corre el seed.
 */

const bcrypt = require('bcryptjs');
const db = require('../../src/config/db');

const hash = bcrypt.hashSync('test1234', 10);

/** Carga todos los datos de prueba en una sola transacción. */
db.transaction(async () => {
  // --- Planes de suscripción: ya los crea la migración (son datos de referencia, también para producción) ---
  const planDe = db.prepare('SELECT id FROM planes_suscripcion WHERE max_alumnos = ?');
  const basico = (await planDe.get(30)).id;
  const medio = (await planDe.get(80)).id;

  // --- Usuarios ---
  const usuario = db.prepare(
    'INSERT INTO usuarios (nombre, email, password_hash, rol) VALUES (?, ?, ?, ?)'
  );
  const admin = (await usuario.run('Super Admin', 'admin@fitmesh.test', hash, 'superadmin')).lastInsertRowid;
  const dueno = (await usuario.run('Entrenador Demo', 'entrenador@fitmesh.test', hash, 'entrenador')).lastInsertRowid;
  const entrenador2 = (await usuario.run('Entrenadora Dos', 'entrenador2@fitmesh.test', hash, 'entrenador')).lastInsertRowid;
  const atleta1 = (await usuario.run('Atleta Demo', 'atleta@fitmesh.test', hash, 'atleta')).lastInsertRowid;
  const atleta2 = (await usuario.run('Atleta Sin Entrenador', 'atleta2@fitmesh.test', hash, 'atleta')).lastInsertRowid;

  // --- Agrupación con dueño y miembros ---
  const agrupacion = (await db
    .prepare(
      `INSERT INTO agrupaciones (nombre, localidad, codigo_invitacion, plan_id, vence_el)
       VALUES ('Runners Demo', 'Villa Mercedes, San Luis', 'RUNNERS-DEMO', ?, hoy('+1 month'))`
    )
    .run(medio)).lastInsertRowid;

  const membresia = db.prepare(
    `INSERT INTO membresias (usuario_id, agrupacion_id, es_dueno, estado, resuelta_en, resuelta_por)
     VALUES (?, ?, ?, 'activa', ahora(), ?)`
  );
  await membresia.run(dueno, agrupacion, 1, admin);
  await membresia.run(entrenador2, agrupacion, 0, dueno);
  await membresia.run(atleta1, agrupacion, 0, dueno);
  await membresia.run(atleta2, agrupacion, 0, dueno);

  // --- Alumnos: uno con entrenador, otro en el panel general sin asignar ---
  const alumno = db.prepare('INSERT INTO alumnos (usuario_id, entrenador_id) VALUES (?, ?)');
  await alumno.run(atleta1, dueno);
  await alumno.run(atleta2, null);
  await db.prepare('INSERT INTO historial_entrenador (alumno_id, entrenador_id) VALUES (?, ?)').run(atleta1, dueno);

  // --- Agrupación creada por el superadmin, todavía sin dueño (código de dueño de un solo uso) ---
  await db.prepare(
    `INSERT INTO agrupaciones (nombre, codigo_invitacion, codigo_dueno, dueno_email, plan_id)
     VALUES ('Club Sin Dueño', 'CLUB-SIN-DUENO', 'DUEN-DEM2', 'dueno@fitmesh.test', ?)`
  ).run(basico);
})().then(() => { console.log('Seed cargado.'); return db.cerrar(); })
  .catch((e) => { console.error('Falló el seed:', e.message); process.exit(1); });
