// Capa de acceso a PostgreSQL. Mantiene la misma "forma" que usábamos con SQLite
// (db.prepare(sql).get/all/run y db.transaction), pero ahora TODO es asíncrono: hay que usar await.
const { AsyncLocalStorage } = require('async_hooks');
const { Pool, types } = require('pg');
const { databaseUrl, databaseSsl } = require('./env');

// Postgres devuelve COUNT/SUM (bigint) y AVG (numeric) como texto; los pasamos a número de JavaScript.
types.setTypeParser(20, (v) => parseInt(v, 10));
types.setTypeParser(1700, (v) => parseFloat(v));

const pool = new Pool({
  connectionString: databaseUrl,
  ssl: databaseSsl ? { rejectUnauthorized: false } : undefined,
  max: 10,
});
pool.on('error', (e) => console.error('Error en una conexión inactiva de la base:', e.message));

// Dentro de una transacción, todas las consultas deben usar LA MISMA conexión.
// AsyncLocalStorage "recuerda" cuál es mientras dure la transacción, así los models no se enteran.
const contexto = new AsyncLocalStorage();

// Los SQL del proyecto usan ? como parámetro; Postgres usa $1, $2, ... (se ignoran los ? dentro de textos entre comillas)
function aPostgres(sql) {
  let n = 0;
  let enTexto = false;
  let salida = '';
  for (const c of sql) {
    if (c === "'") enTexto = !enTexto;
    salida += c === '?' && !enTexto ? `$${++n}` : c;
  }
  return salida;
}

// Tablas que tienen columna "id": a un INSERT en ellas le pedimos el id nuevo (equivale a lastInsertRowid)
let tablasConId;
async function cargarTablasConId() {
  if (!tablasConId) {
    const r = await pool.query(
      `SELECT table_name FROM information_schema.columns
       WHERE table_schema = current_schema() AND column_name = 'id'`
    );
    tablasConId = new Set(r.rows.map((f) => f.table_name));
  }
  return tablasConId;
}

async function ejecutar(sql, params) {
  const cliente = contexto.getStore()?.cliente || pool;
  return cliente.query(sql, params);
}

function prepare(sqlOriginal) {
  return {
    async all(...params) {
      return (await ejecutar(aPostgres(sqlOriginal), params)).rows;
    },
    async get(...params) {
      return (await ejecutar(aPostgres(sqlOriginal), params)).rows[0];
    },
    // Devuelve { changes, lastInsertRowid } como antes
    async run(...params) {
      let sql = sqlOriginal;
      const insert = /^\s*INSERT\s+(OR\s+IGNORE\s+)?INTO\s+(\w+)/i.exec(sql);
      let pideId = false;
      if (insert) {
        if (insert[1]) sql = sql.replace(/INSERT\s+OR\s+IGNORE\s+INTO/i, 'INSERT INTO') + ' ON CONFLICT DO NOTHING';
        if (!/\bRETURNING\b/i.test(sql) && (await cargarTablasConId()).has(insert[2].toLowerCase())) {
          sql += ' RETURNING id';
          pideId = true;
        }
      }
      const r = await ejecutar(aPostgres(sql), params);
      return { changes: r.rowCount, lastInsertRowid: pideId ? r.rows[0]?.id : undefined };
    },
  };
}

// db.transaction(async () => { ... })  devuelve una función; al llamarla se ejecuta TODO o NADA.
// Si ya estamos dentro de una transacción, se une a ella.
function transaction(fn) {
  return async (...args) => {
    if (contexto.getStore()) return fn(...args);
    const cliente = await pool.connect();
    try {
      await cliente.query('BEGIN');
      const resultado = await contexto.run({ cliente }, () => fn(...args));
      await cliente.query('COMMIT');
      return resultado;
    } catch (e) {
      await cliente.query('ROLLBACK').catch(() => {});
      throw e;
    } finally {
      cliente.release();
    }
  };
}

// Varias sentencias seguidas (migraciones) o una consulta suelta
const exec = (sql) => ejecutar(sql);
const query = (sql, params) => ejecutar(aPostgres(sql), params);
const cerrar = () => pool.end();

module.exports = { prepare, transaction, exec, query, cerrar, pool };
