/** @fileoverview Todo lo de la PWA que vive fuera de React: registrar el service worker y atrapar el aviso de "instalable". */

/** Evento de instalación que entrega el navegador, y funciones que escuchan cambios. */
let eventoInstalacion = null; // Chrome/Android lo manda una sola vez: hay que guardarlo para usarlo cuando el alumno toque el botón
const oyentes = new Set();
/** Avisa a quienes escuchan que cambió la posibilidad de instalar. */
const avisar = () => oyentes.forEach((fn) => fn());

/** Escucha los eventos de instalación y registra el service worker. */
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

/**
 * Para que un componente se entere cuando el navegador dice "esto se puede instalar"
 * @param {function(): void} fn
 * @returns {function(): void} Para dejar de escuchar.
 */
export function suscribirInstalacion(fn) {
  oyentes.add(fn);
  return () => oyentes.delete(fn);
}
/** Indica si el navegador permite instalar ahora. */
export const puedeInstalarse = () => eventoInstalacion !== null;

/** Muestra el cartel de instalación del navegador. */
export async function instalar() {
  if (!eventoInstalacion) return;
  eventoInstalacion.prompt();
  await eventoInstalacion.userChoice;
  eventoInstalacion = null;
  avisar();
}

/**
 * ¿Ya está abierta como app instalada?
 * @returns {boolean}
 */
export function enAppInstalada() {
  return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
}

/**
 * iPhone/iPad no tienen botón de instalar: hay que explicar "Compartir → Agregar a inicio"
 * @returns {boolean}
 */
export function esIOS() {
  const ua = window.navigator.userAgent;
  return /iphone|ipad|ipod/i.test(ua) || (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
}

/** Borra los datos guardados para uso sin conexión (se llama al entrar y al salir de una cuenta) */
export function limpiarDatosOffline() {
  if ('serviceWorker' in navigator) navigator.serviceWorker.controller?.postMessage('limpiar-datos');
}
