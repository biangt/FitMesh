// Crea un error con código HTTP. El errorHandler (middlewares/errorHandler.js)
// lo convierte en una respuesta JSON con ese código.
// "extra" es opcional: { codigo, datos } viajan en la respuesta para que el front pueda ofrecer opciones.
function httpError(status, mensaje, extra = {}) {
  const error = new Error(mensaje);
  error.status = status;
  if (extra.codigo) error.codigo = extra.codigo;
  if (extra.datos) error.datos = extra.datos;
  return error;
}

module.exports = httpError;
