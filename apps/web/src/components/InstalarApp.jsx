/** @fileoverview Tarjeta que ofrece instalar la app (PWA). */

import { useEffect, useState } from 'react';
import { enAppInstalada, esIOS, instalar, puedeInstalarse, suscribirInstalacion } from '../utils/pwa.js';

/** Clave de localStorage que recuerda el "Ahora no". */
const CLAVE = 'fitmesh_instalar_oculto';
/** Indica si la persona ya ocultó la tarjeta. */
const leerOculto = () => { try { return localStorage.getItem(CLAVE) === '1'; } catch { return false; } };

/**
 * Tarjeta "Instalá FitMesh en tu celular": botón en Android, instrucciones en iPhone.
 * No aparece si ya está instalada, si no se puede instalar o si el alumno tocó "Ahora no".
 * @returns {?JSX.Element}
 */
export default function InstalarApp() {
  const [, redibujar] = useState(0);
  const [oculto, setOculto] = useState(leerOculto);
  useEffect(() => suscribirInstalacion(() => redibujar((n) => n + 1)), []);

  if (oculto || enAppInstalada()) return null;
  const android = puedeInstalarse();
  const ios = esIOS();
  if (!android && !ios) return null;

  /** Esconde la tarjeta y lo recuerda. */
  function ocultar() {
    try { localStorage.setItem(CLAVE, '1'); } catch { /* si no deja guardar, se oculta solo en esta visita */ }
    setOculto(true);
  }

  return (
    <div className="flex items-center gap-3 rounded-[22px] border border-lavanda bg-white px-4 py-3">
      <img src="/icons/icon-192.png" alt="" className="size-11 rounded-xl" />
      <div className="flex-1 text-sm">
        <p className="font-semibold text-violeta">Instalá FitMesh en tu celular</p>
        <p className="text-xs text-gris">
          {android ? 'Se abre como una app y tu plan queda a mano.' : <>Tocá <b>Compartir</b> y después <b>Agregar a inicio</b>.</>}
        </p>
      </div>
      <div className="flex flex-col gap-1 shrink-0">
        {android && <button onClick={instalar} className="rounded-full bg-naranja text-white px-4 py-1.5 text-sm font-semibold">Instalar</button>}
        <button onClick={ocultar} className="text-xs text-gris underline">Ahora no</button>
      </div>
    </div>
  );
}
