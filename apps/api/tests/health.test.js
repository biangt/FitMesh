/** @fileoverview Prueba automática de GET /api/health. */

const test = require('node:test');
const assert = require('node:assert');
const app = require('../src/app');

/** Levanta la app en un puerto libre y verifica que responda 200 y ok. */
test('GET /api/health responde ok', async () => {
  const server = app.listen(0);
  const { port } = server.address();
  const res = await fetch(`http://localhost:${port}/api/health`);
  const body = await res.json();
  server.close();
  assert.strictEqual(res.status, 200);
  assert.strictEqual(body.ok, true);
});
