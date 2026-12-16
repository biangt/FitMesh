/**
 * @fileoverview Copia de seguridad de la base PostgreSQL usando pg_dump (viene con PostgreSQL).
 * Uso:  npm run backup            -> guarda en apps/api/db/backups/ y conserva las últimas 14
 *       BACKUP_DIR=/otra/carpeta npm run backup
 * En Neon además hay restauración a un punto del tiempo desde su panel (ver docs/produccion.md).
 */

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const { databaseUrl } = require('../src/config/env');

/** Carpeta donde se guardan los backups (BACKUP_DIR o db/backups). */
const carpeta = path.resolve(__dirname, '..', process.env.BACKUP_DIR || 'db/backups');
const conservar = Number(process.env.BACKUP_KEEP) || 14;
fs.mkdirSync(carpeta, { recursive: true });

const sello = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const destino = path.join(carpeta, `fitmesh-${sello}.sql`);

/**
 * Proceso de pg_dump que escribe la base completa en un archivo .sql.
 * La URL se pasa como argumento a pg_dump (no se imprime en pantalla)
 */
const dump = spawn('pg_dump', ['--no-owner', '--no-privileges', '--file', destino, databaseUrl], { stdio: ['ignore', 'inherit', 'inherit'] });

dump.on('error', (e) => {
  console.error(e.code === 'ENOENT'
    ? 'No se encontró pg_dump. Instalá las herramientas de cliente de PostgreSQL (o usá el backup de Neon desde su panel).'
    : `Falló el backup: ${e.message}`);
  process.exit(1);
});
dump.on('close', (codigo) => {
  if (codigo !== 0) { try { fs.unlinkSync(destino); } catch {} console.error('Falló pg_dump (código ' + codigo + ').'); process.exit(1); }
  const viejos = fs.readdirSync(carpeta).filter((f) => /^fitmesh-.*\.sql$/.test(f)).sort().slice(0, -conservar);
  viejos.forEach((f) => fs.unlinkSync(path.join(carpeta, f)));
  console.log(`Backup creado: ${destino}${viejos.length ? ` (borrados ${viejos.length} antiguos)` : ''}`);
});
