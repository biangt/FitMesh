/** @fileoverview Aviso que aparece cuando no hay internet. */

import { useEffect, useState } from 'react';

/**
 * Franja que aparece cuando el celular pierde internet. La app sigue mostrando lo último que se vio.
 * @param {object} props
 * @param {boolean} [props.corto=false] - Usa el texto corto (login y registro).
 * @returns {?JSX.Element}
 */
export default function AvisoSinConexion({ corto = false }) {
  const [online, setOnline] = useState(() => navigator.onLine);
  useEffect(() => {
    const alCambiar = () => setOnline(navigator.onLine);
    window.addEventListener('online', alCambiar);
    window.addEventListener('offline', alCambiar);
    return () => { window.removeEventListener('online', alCambiar); window.removeEventListener('offline', alCambiar); };
  }, []);
  if (online) return null;
  return (
    <p role="status" className="sticky top-2 z-30 rounded-2xl border border-naranja bg-durazno px-4 py-2 text-sm shadow-sm">
      <b>Sin conexión.</b>{' '}
      {corto ? 'Conectate a internet para continuar.' : 'Ves lo último que cargaste; para marcar sesiones o guardar datos necesitás internet.'}
    </p>
  );
}
