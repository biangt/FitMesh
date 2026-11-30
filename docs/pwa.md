# PWA del alumno (app instalable)

Una PWA es la misma página web, pero el celular puede instalarla como una app: ícono en la pantalla de inicio, pantalla completa y apertura rápida. FitMesh la usa para que el alumno tenga su plan a mano, incluso con mala señal.

## Las piezas (todas en `apps/web`)
| Archivo | Para qué sirve |
|---|---|
| `public/manifest.webmanifest` | La "ficha" de la app: nombre, colores (violeta/crema), íconos y pantalla de inicio (`/atleta`). |
| `public/icons/*` | Logo **provisorio** (una F crema sobre violeta con un punto naranja). `icon.svg` es el original; los PNG se generan de ahí. `icon-maskable-512.png` es la versión a sangre que Android recorta con la forma que quiera. `apple-touch-icon.png` es para iPhone. |
| `public/sw.js` | El *service worker*: un script que corre al costado de la página y decide si cada pedido se responde desde internet o desde lo guardado. |
| `index.html` | Enlaza el manifest y agrega los datos para iPhone. |
| `src/utils/pwa.js` | Registra el service worker (solo en la versión compilada) y atrapa el aviso "esto se puede instalar". |
| `src/components/InstalarApp.jsx` | Tarjeta "Instalá FitMesh": botón en Android, instrucciones en iPhone ("Compartir → Agregar a inicio"). Se puede cerrar con "Ahora no". |
| `src/components/AvisoSinConexion.jsx` | Franja naranja cuando se pierde internet. |

## Qué se guarda y cómo (estrategias del service worker)
| Qué | Estrategia | Por qué |
|---|---|---|
| Código, estilos (`/assets/…`), íconos, tipografía | Primero lo guardado | Son archivos que no cambian: el nombre lleva un hash. |
| La app (páginas) | Primero internet, si falla lo guardado | Con señal siempre abre la versión nueva. |
| Datos del alumno (`/api/mi/…`: plan, historial, perfil, registros) | Primero internet (espera 5 s), si falla lo último visto | Modo sin conexión **de solo lectura**. |
| Todo lo demás (login, guardar, panel del profe, superadmin) | Directo a internet, no se guarda | No queremos copias de otra información. |

Sin conexión el alumno puede ver su plan, historial y datos, pero no marcar sesiones ni guardar (aparece "Sin conexión a internet…"). Marcar sesiones sin señal y sincronizar después queda para más adelante.

## Privacidad
Los datos guardados para uso sin conexión se borran al **cerrar sesión** y al **iniciar sesión** (así otra persona que use el mismo celular no ve el plan de la cuenta anterior). Si la sesión se vence sola, quedan hasta el próximo ingreso.

## Cómo probarla
El service worker **solo corre en la versión compilada** (en `npm run web` está desactivado para no confundir al guardar cambios).
1. Con la API corriendo (`npm run api`):
   ```
   npm run build -w apps/web
   npm run preview -w apps/web
   ```
2. Abrir `http://localhost:4173`, entrar como `atleta@fitmesh.test` y recargar una vez.
3. Chrome → F12 → **Application**: en *Manifest* se ven el nombre y los íconos; en *Service Workers* debe decir "activated". Para probar sin internet: pestaña *Network* → "Offline" (o *Service Workers* → Offline) y recargar: la app abre con el último plan.
4. Instalar: en Chrome de escritorio aparece el ícono de instalar en la barra de direcciones; en Android, el botón "Instalar" de la tarjeta. En iPhone hay que usar Safari.
5. Opcional: pestaña **Lighthouse** → categoría "Progressive Web App".

Para probar en un celular real hace falta HTTPS (la app publicada o un túnel). `localhost` solo cuenta como seguro en la propia compu.

## Cambiar el logo cuando esté definitivo
Reemplazar los archivos de `public/icons/` (mismos nombres y tamaños: 192, 512, maskable 512 con el dibujo dentro del 80% central, apple-touch 180 y favicon 32) y subir `VERSION` en `public/sw.js` (por ejemplo `v2`) para que los celulares renueven lo guardado.

## Camino a Google Play (más adelante)
La PWA no se borra: se "envuelve" como Trusted Web Activity (Bubblewrap o PWABuilder). Requiere la web publicada con HTTPS y un archivo `/.well-known/assetlinks.json`.
