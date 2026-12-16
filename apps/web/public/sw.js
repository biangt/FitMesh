/**
 * @fileoverview Service worker de FitMesh: un script que corre "al costado" de la página y decide, pedido por pedido,
 * si se responde desde internet o desde lo que quedó guardado en el celular.
 *
 * Estrategias (cada una resuelve un caso):
 *  - Código y estilos (/assets/...), íconos y fuentes: "primero lo guardado" (son archivos que no cambian: el nombre lleva un hash).
 *  - Páginas (la app de React): "primero internet, si falla lo guardado", así siempre abre la versión nueva si hay señal.
 *  - Datos del alumno (/api/mi/...): "primero internet (con tope de 5 s), si falla lo último que se vio" -> modo sin conexión de solo lectura.
 *  - Cualquier otro pedido (login, guardar, panel del profe...) pasa directo a internet y NO se guarda.
 */

/** Versión de la caché, nombres de las cachés y tiempos máximos de espera. */
const VERSION = 'v3'; // subir el número fuerza a todos los celulares a renovar lo guardado
const CACHE_APP = `fitmesh-app-${VERSION}`;
const CACHE_DATOS = `fitmesh-datos-${VERSION}`;
const ESPERA_RED_MS = 5000;
const ESPERA_PAGINA_MS = 4000; // si el servidor tarda más (Render gratis dormido), abrimos la app guardada

// --- Instalación: guardamos la "cáscara" de la app para poder abrirla sin conexión ---
/** Al instalarse, precarga la app. */
self.addEventListener('install', (evento) => {
  evento.waitUntil(precargar().then(() => self.skipWaiting()));
});

/**
 * Guarda la página principal y los archivos que ella nombra.
 * @returns {Promise<void>}
 */
async function precargar() {
  const cache = await caches.open(CACHE_APP);
  const respuesta = await fetch('/', { cache: 'reload' });
  const html = await respuesta.clone().text();
  await cache.put('/', respuesta);
  // El HTML de Vite nombra los archivos con hash (/assets/index-abc123.js): los leemos de ahí.
  const archivos = [...html.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
  await cache.addAll([...archivos, '/manifest.webmanifest', '/icons/icon-192.png', '/icons/icon-512.png']);
}

// --- Activación: borramos lo guardado por versiones viejas y tomamos el control de las pestañas abiertas ---
/** Al activarse, borra las cachés viejas y toma el control. */
self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((nombres) => Promise.all(nombres.filter((n) => n !== CACHE_APP && n !== CACHE_DATOS).map((n) => caches.delete(n))))
      .then(() => self.clients.claim())
  );
});

// --- Al cerrar sesión la app avisa: se borran los datos guardados para que nadie los vea en ese celular ---
/** Borra los datos guardados cuando la app lo pide. */
self.addEventListener('message', (evento) => {
  if (evento.data === 'limpiar-datos') evento.waitUntil(caches.delete(CACHE_DATOS));
});

/** Elige la estrategia de caché según el tipo de pedido. */
self.addEventListener('fetch', (evento) => {
  const pedido = evento.request;
  if (pedido.method !== 'GET') return; // guardar, loguearse, etc.: siempre a internet
  const url = new URL(pedido.url);

  if (url.origin === self.location.origin) {
    if (url.pathname.startsWith('/api/mi/')) {
      evento.respondWith(primeroRed(pedido, CACHE_DATOS, ESPERA_RED_MS));
    } else if (url.pathname.startsWith('/api/')) {
      return; // el resto de la API no se guarda
    } else if (pedido.mode === 'navigate') {
      evento.respondWith(paginaConRespaldo(pedido));
    } else if (url.pathname.startsWith('/assets/') || url.pathname.startsWith('/icons/') || url.pathname === '/manifest.webmanifest') {
      evento.respondWith(primeroGuardado(pedido));
    }
  } else if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    evento.respondWith(primeroGuardado(pedido)); // la tipografía Outfit
  }
});

/**
 * Responde con lo guardado y, si no está, lo pide a internet y lo guarda.
 * @param {Request} pedido
 * @returns {Promise<Response>}
 */
async function primeroGuardado(pedido) {
  const cache = await caches.open(CACHE_APP);
  const guardado = await cache.match(pedido);
  if (guardado) return guardado;
  const respuesta = await fetch(pedido);
  if (respuesta.ok || respuesta.type === 'opaque') cache.put(pedido, respuesta.clone());
  return respuesta;
}

/**
 * Al abrir la app: si el servidor responde rápido y es nuestra página, se usa esa (siempre la versión nueva).
 * Si tarda (Render gratis se "duerme" y tarda ~1 min en despertar) o contesta con OTRA página
 * (la pantalla de carga de Render), se abre la copia guardada de FitMesh y se ve nuestra propia pantalla.
 * @param {Request} pedido
 * @returns {Promise<Response>}
 */
async function paginaConRespaldo(pedido) {
  const guardada = await caches.match('/');
  const red = fetch(pedido);
  red.catch(() => {}); // si pierde la carrera y falla después, que no quede un error suelto
  try {
    if (!guardada) return await red; // primera vez en este celular: no hay copia, se espera a internet
    const respuesta = await Promise.race([
      red,
      new Promise((_, rechazar) => setTimeout(() => rechazar(new Error('lento')), ESPERA_PAGINA_MS)),
    ]);
    const esLaApp = respuesta.ok && (await respuesta.clone().text()).includes('id="root"');
    return esLaApp ? respuesta : guardada;
  } catch {
    // Sin conexión o servidor muy lento: React se abre desde la copia guardada
    return guardada || Response.error();
  }
}

/**
 * Pide a internet con un tiempo máximo; si falla, responde con la copia guardada.
 * @param {Request} pedido
 * @param {string} nombreCache
 * @param {number} esperaMs
 * @returns {Promise<Response>}
 */
async function primeroRed(pedido, nombreCache, esperaMs) {
  const cache = await caches.open(nombreCache);
  try {
    const respuesta = await Promise.race([
      fetch(pedido),
      new Promise((_, rechazar) => setTimeout(() => rechazar(new Error('lento')), esperaMs)),
    ]);
    if (respuesta.ok) cache.put(pedido, respuesta.clone()); // solo se guarda si salió bien (no errores ni 401)
    return respuesta;
  } catch {
    return (await cache.match(pedido)) || Response.error();
  }
}
