/**
 * @fileoverview Aplica las migraciones pendientes (db/migrations/*.sql, en orden) a la base PostgreSQL de DATABASE_URL.
 * Cada migración corre en una transacción y se anota en la tabla _migraciones: correrlo dos veces no rompe nada.
 */

const fs = require('fs');
const path = require('path');
const db = require('../src/config/db');

/** Crea la tabla _migraciones si falta y aplica, en orden, los .sql que todavía no corrieron. */
(async () => {
  await db.exec(`CREATE TABLE IF NOT EXISTS _migraciones (
    nombre TEXT PRIMARY KEY,
    aplicada_en TEXT NOT NULL DEFAULT to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD HH24:MI:SS')
  )`);
  const hechas = new Set((await db.prepare('SELECT nombre FROM _migraciones').all()).map((f) => f.nombre));
  const carpeta = path.join(__dirname, 'migrations');
  const archivos = fs.readdirSync(carpeta).filter((f) => f.endsWith('.sql')).sort();

  let aplicadas = 0;
  for (const archivo of archivos) {
    if (hechas.has(archivo)) continue;
    const sql = fs.readFileSync(path.join(carpeta, archivo), 'utf8');
    await db.transaction(async () => {
      await db.exec(sql);
      await db.prepare('INSERT INTO _migraciones (nombre) VALUES (?)').run(archivo);
    })();
    console.log(`Migración aplicada: ${archivo}`);
    aplicadas++;
  }
  if (!aplicadas) console.log('La base ya está al día.');
  await db.cerrar();
})().catch((e) => { console.error('Falló la migración:', e.message); process.exit(1); });
