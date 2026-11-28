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
  const res = await fetch('/api' + ruta, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(sesion?.token ? { Authorization: `Bearer ${sesion.token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const datos = await res.json().catch(() => ({}));
  if (!res.ok) {
    const error = new Error(datos.error || datos.mensaje || 'Algo salió mal');
    error.status = res.status;
    throw error;
  }
  return datos;
}
