// Ejecuta en orden los .sql de db/migrations que todavía no se aplicaron.
const fs = require('fs');
const path = require('path');
const db = require('../src/config/db');

db.exec(`CREATE TABLE IF NOT EXISTS _migraciones (
  nombre TEXT PRIMARY KEY,
  aplicada_en TEXT NOT NULL DEFAULT (datetime('now'))
)`);

const dir = path.join(__dirname, 'migrations');
const hechas = new Set(db.prepare('SELECT nombre FROM _migraciones').all().map((r) => r.nombre));
const pendientes = fs.readdirSync(dir).filter((f) => f.endsWith('.sql') && !hechas.has(f)).sort();

for (const archivo of pendientes) {
  const sql = fs.readFileSync(path.join(dir, archivo), 'utf8');
  db.transaction(() => {
    db.exec(sql);
    db.prepare('INSERT INTO _migraciones (nombre) VALUES (?)').run(archivo);
  })();
  console.log('Migración aplicada:', archivo);
}
if (!pendientes.length) console.log('No hay migraciones pendientes.');
