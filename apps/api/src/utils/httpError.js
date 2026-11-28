// Crea un error con código HTTP. El errorHandler (middlewares/errorHandler.js)
// lo convierte en una respuesta JSON con ese código.
function httpError(status, mensaje) {
  const error = new Error(mensaje);
  error.status = status;
  return error;
}

module.exports = httpError;
