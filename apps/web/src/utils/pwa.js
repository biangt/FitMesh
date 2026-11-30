// Todo lo de la PWA que vive fuera de React: registrar el service worker y atrapar el aviso de "instalable".

let eventoInstalacion = null; // Chrome/Android lo manda una sola vez: hay que guardarlo para usarlo cuando el alumno toque el botón
const oyentes = new Set();
const avisar = () => oyentes.forEach((fn) => fn());

export function iniciarPWA() {
  if (typeof window === 'undefined') return;

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // frenamos el cartel automático del navegador y mostramos nuestro botón
    eventoInstalacion = e;
    avisar();
  });
  window.addEventListener('appinstalled', () => {
    eventoInstalacion = null;
    avisar();
  });

  if (!('serviceWorker' in navigator)) return;
  if (import.meta.env.PROD) {
    // Solo en la versión publicada (npm run build): en desarrollo un service worker confundiría al guardar cambios.
    window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
  } else {
    navigator.serviceWorker.getRegistrations().then((registros) => registros.forEach((r) => r.unregister()));
  }
}

// Para que un componente se entere cuando el navegador dice "esto se puede instalar"
export function suscribirInstalacion(fn) {
  oyentes.add(fn);
  return () => oyentes.delete(fn);
}
export const puedeInstalarse = () => eventoInstalacion !== null;

export async function instalar() {
  if (!eventoInstalacion) return;
  eventoInstalacion.prompt();
  await eventoInstalacion.userChoice;
  eventoInstalacion = null;
  avisar();
}

// ¿Ya está abierta como app instalada?
export function enAppInstalada() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

// iPhone/iPad no tienen botón de instalar: hay que explicar "Compartir → Agregar a inicio"
export function esIOS() {
  const ua = window.navigator.userAgent;
  return /iphone|ipad|ipod/i.test(ua) || (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
}

// Borra los datos guardados para uso sin conexión (se llama al entrar y al salir de una cuenta)
export function limpiarDatosOffline() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.controller?.postMessage('limpiar-datos');
}
