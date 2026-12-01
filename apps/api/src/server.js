const app = require('./app');
const { port } = require('./config/env');
const { iniciarTareas } = require('./services/avisos.service');
app.listen(port, () => {
  console.log(`FitMesh API escuchando en http://localhost:${port}`);
  iniciarTareas(); // revisión diaria de avisos (vencimientos, planes por terminar, cupos)
});
