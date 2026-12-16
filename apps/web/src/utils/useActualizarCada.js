/** @fileoverview Hook para repetir una función cada cierto tiempo. */

import { useEffect, useRef } from 'react';

/**
 * Vuelve a ejecutar una función cada tanto (y al volver a la pestaña del navegador) mientras la pantalla está abierta.
 * Sirve para que una lista se ponga al día sola (ej: solicitudes nuevas) sin tener que salir y volver a entrar.
 * Solo consulta si la pestaña está visible, así no gasta datos ni despierta el servidor de balde.
 * @param {function(): void} funcion
 * @param {number} [ms=20000] - Cada cuánto, en milisegundos.
 */
export function useActualizarCada(funcion, ms = 20000) {
  const guardada = useRef(funcion);
  guardada.current = funcion;
  useEffect(() => {
    const correr = () => { if (document.visibilityState === 'visible') guardada.current(); };
    const reloj = setInterval(correr, ms);
    document.addEventListener('visibilitychange', correr);
    return () => { clearInterval(reloj); document.removeEventListener('visibilitychange', correr); };
  }, [ms]);
}
