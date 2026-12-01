// Ejecuta en orden los .sql de db/migrations que todavía no se aplicaron.
//
// Base de datos creada ANTES del esquema definitivo (migraciones 001_init ... 009 de la carpeta
// db/migraciones_historial): se completa con las migraciones antiguas que le falten y se anota el
// esquema definitivo como ya aplicado, sin tocar los datos.
const fs = require('fs');
const path = require('path');
const db = require('../src/config/db');

const BASE = '001_esquema_inicial.sql';
const dir = path.join(__dirname, 'migrations');
const dirHistorial = path.join(__dirname, 'migraciones_historial');

db.exec(`CREATE TABLE IF NOT EXISTS _migraciones (
  nombre TEXT PRIMARY KEY,
  aplicada_en TEXT NOT NULL DEFAULT (datetime('now'))
)`);

const aplicar = (carpeta, archivo) => {
  const sql = fs.readFileSync(path.join(carpeta, archivo), 'utf8');
  db.transaction(() => {
    db.exec(sql);
    db.prepare('INSERT INTO _migraciones (nombre) VALUES (?)').run(archivo);
  })();
  console.log('Migración aplicada:', archivo);
};

let hechas = new Set(db.prepare('SELECT nombre FROM _migraciones').all().map((r) => r.nombre));

// ¿Es una base vieja (ya tiene tablas pero nunca vio el esquema definitivo)?
const tieneTablas = !!db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'usuarios'").get();
if (tieneTablas && !hechas.has(BASE)) {
  const antiguas = fs.existsSync(dirHistorial) ? fs.readdirSync(dirHistorial).filter((f) => f.endsWith('.sql')).sort() : [];
  const faltan = antiguas.filter((f) => !hechas.has(f));
  const ULTIMA_ANTIGUA = '009_recuperar_password.sql';
  if (!hechas.has(ULTIMA_ANTIGUA) && !antiguas.includes(ULTIMA_ANTIGUA)) {
    console.error('Esta base es antigua y falta la carpeta db/migraciones_historial para actualizarla. Reiniciá la base (ver docs/pruebas.md) o restaurá esa carpeta.');
    process.exit(1);
  }
  for (const f of faltan) aplicar(dirHistorial, f);
  db.prepare('INSERT INTO _migraciones (nombre) VALUES (?)').run(BASE);
  console.log('Base existente: se registró el esquema definitivo (', BASE, ') sin modificar datos.');
  hechas = new Set(db.prepare('SELECT nombre FROM _migraciones').all().map((r) => r.nombre));
}

const pendientes = fs.readdirSync(dir).filter((f) => f.endsWith('.sql') && !hechas.has(f)).sort();
for (const archivo of pendientes) aplicar(dir, archivo);
if (!pendientes.length) console.log('No hay migraciones pendientes.');
