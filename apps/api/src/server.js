/** @fileoverview Punto de entrada: levanta el servidor y programa las tareas de avisos. */

const app = require('./app');
const { port } = require('./config/env');
const { iniciarTareas } = require('./services/avisos.service');
/** Empieza a escuchar pedidos en el puerto configurado. */
app.listen(port, () => {
  console.log(`FitMesh API escuchando en http://localhost:${port}`);
  iniciarTareas(); // revisión diaria de avisos (vencimientos, planes por terminar, cupos)
});
