/** @fileoverview Funciones para hablar con la API. Todo lo que empieza con /api lo reenvía Vite al puerto 3000. */

/** Clave de localStorage donde se guarda la sesión. */
const CLAVE = 'fitmesh_sesion';

/** @returns {?{token: string, usuario: object}} */
export function leerSesion() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE)) || null;
  } catch {
    return null;
  }
}

/** @param {?object} sesion - null la borra. */
export function guardarSesion(sesion) {
  try {
    if (sesion) localStorage.setItem(CLAVE, JSON.stringify(sesion));
    else localStorage.removeItem(CLAVE);
  } catch {
    /* si el navegador no deja guardar, la sesión vive solo en memoria */
  }
}

/**
 * Hace un pedido a la API, agregando el token si hay sesión.
 * @param {string} ruta - Sin el prefijo /api.
 * @param {{method?: string, body?: object}} [opciones]
 * @returns {Promise<object>} La respuesta JSON.
 * @throws {Error} Con status, codigo y datos.
 */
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
    if (navigator.onLine) console.warn('[FitMesh] No se pudo conectar con la API. ¿Está corriendo (npm run api)? Ruta:', ruta);
    throw new Error(navigator.onLine
      ? 'No pudimos conectarnos con el servidor. Probá de nuevo en unos minutos.'
      : 'Sin conexión a internet. Probá de nuevo cuando tengas señal.');
  }
  const datos = await res.json().catch(() => ({}));
  if (!res.ok) {
    // Si la API no contestó con un mensaje propio, el usuario ve un texto simple;
    // la pista técnica para el equipo queda solo en la consola del navegador (F12).
    if (!datos.error && !datos.mensaje) {
      const tecnica = res.status === 404
        ? 'La API no reconoce esta ruta: reiniciala (Ctrl+C y npm run api) para que tome los cambios.'
        : res.status >= 500 ? 'La API respondió con error del servidor: mirá la terminal donde corre npm run api.' : 'Respuesta de error sin mensaje.';
      console.warn(`[FitMesh] ${method} /api${ruta} → ${res.status}. ${tecnica}`);
    }
    const pista = res.status === 404
      ? 'No pudimos completar la acción. Probá de nuevo en unos minutos.'
      : res.status >= 500 ? 'Tuvimos un problema en el servidor. Probá de nuevo en unos minutos.' : 'Algo salió mal';
    const error = new Error(datos.error || datos.mensaje || pista);
    error.status = res.status;
    error.codigo = datos.codigo;
    error.datos = datos.datos; // datos extra para que la pantalla ofrezca opciones (ej: planes que se cruzan)
    // La agrupación se suspendió con la sesión abierta: mandamos a la pantalla de aviso.
    if (datos.codigo === 'AGRUPACION_SUSPENDIDA' && window.location.pathname !== '/suspendida') {
      window.location.assign('/suspendida');
    }
    throw error;
  }
  return datos;
}
