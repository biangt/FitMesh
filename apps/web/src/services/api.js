// Funciones para hablar con la API. Todo lo que empieza con /api lo reenvía Vite al puerto 3000.
const CLAVE = 'fitmesh_sesion';

export function leerSesion() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE)) || null;
  } catch {
    return null;
  }
}

export function guardarSesion(sesion) {
  try {
    if (sesion) localStorage.setItem(CLAVE, JSON.stringify(sesion));
    else localStorage.removeItem(CLAVE);
  } catch {
    /* si el navegador no deja guardar, la sesión vive solo en memoria */
  }
}

export async function api(ruta, { method = 'GET', body } = {}) {
  const sesion = leerSesion();
  let res;
  try {
    res = await fetch('/api' + ruta, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(sesion?.token ? { Authorization: `Bearer ${sesion.token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error(navigator.onLine
      ? 'No se pudo conectar con el servidor. ¿Está corriendo la API (npm run api)?'
      : 'Sin conexión a internet. Probá de nuevo cuando tengas señal.');
  }
  const datos = await res.json().catch(() => ({}));
  if (!res.ok) {
    // Si la API no contestó con un mensaje propio, damos una pista según el código.
    const pista = res.status === 404
      ? 'La API no reconoce esta acción: detenela (Ctrl+C) y volvé a iniciarla con npm run api para que tome los cambios.'
      : res.status >= 500 ? 'La API no respondió bien. Revisá que esté corriendo (npm run api) y mirá la consola.' : 'Algo salió mal';
    const error = new Error(datos.error || datos.mensaje || pista);
    error.status = res.status;
    // La agrupación se suspendió con la sesión abierta: mandamos a la pantalla de aviso.
    if (datos.codigo === 'AGRUPACION_SUSPENDIDA' && window.location.pathname !== '/suspendida') {
      window.location.assign('/suspendida');
    }
    throw error;
  }
  return datos;
}
