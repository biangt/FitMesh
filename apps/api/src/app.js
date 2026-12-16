/** @fileoverview Arma la aplicación Express: middlewares, rutas de la API y, si existe, la web compilada. */

const path = require('path');
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const { corsOrigin, webDist, trustProxy } = require('./config/env');
const routes = require('./routes');
const { notFound, errorHandler } = require('./middlewares/errorHandler');

/** @type {import('express').Express} */
const app = express();

if (trustProxy) app.set('trust proxy', trustProxy === 'true' ? 1 : Number(trustProxy) || trustProxy);
app.use(cors({ origin: corsOrigin }));
app.use(express.json());

app.use('/api', routes);
app.use('/api', notFound); // una ruta /api inexistente responde JSON, no la web

// Modo "todo junto": si existe la web compilada, la sirve el mismo servidor (mismo origen, sin CORS)
const carpetaWeb = path.resolve(__dirname, '..', webDist);
if (fs.existsSync(path.join(carpetaWeb, 'index.html'))) {
  // sw.js e index.html no se cachean para que las actualizaciones de la PWA lleguen
  app.use(
    express.static(carpetaWeb, {
      setHeaders(res, file) {
        if (/(sw\.js|index\.html)$/.test(file)) res.setHeader('Cache-Control', 'no-cache');
        // Los archivos de /assets llevan un código en el nombre (cambia con cada build): se guardan un año
        else if (/[\\/]assets[\\/]/.test(file)) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
      },
    })
  );
  // Las rutas de React (/login, /panel...) devuelven index.html
  app.use((req, res, next) => {
    if (req.method !== 'GET') return next();
    res.setHeader('Cache-Control', 'no-cache');
    res.sendFile(path.join(carpetaWeb, 'index.html'));
  });
}

app.use(notFound);
app.use(errorHandler);

module.exports = app;
