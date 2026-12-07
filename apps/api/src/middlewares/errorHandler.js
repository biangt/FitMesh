function notFound(req, res) {
  res.status(404).json({ error: 'Ruta no encontrada' });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Postgres 22P02 = valor con formato inválido (ej: un id que no es número) → es culpa del pedido, no del servidor
  if (err.code === '22P02' || err.code === '22003') {
    return res.status(400).json({ error: 'Dato inválido en el pedido' });
  }
  const status = err.status || 500;
  if (status === 500) {
    console.error(err);
    // No mostrar detalles internos (SQL, rutas) al cliente
    return res.status(500).json({ error: 'Error interno del servidor' });
  }
  res.status(status).json({
    error: err.message,
    ...(err.codigo && { codigo: err.codigo }),
    ...(err.datos && { datos: err.datos }),
  });
}

module.exports = { notFound, errorHandler };
