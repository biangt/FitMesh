/** @fileoverview Código de invitación y datos de la agrupación. */

import { useEffect, useState } from 'react';
import { api } from '../services/api.js';

/** Elige singular o plural según la cantidad. */
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

/**
 * Cartel del profesor con el código para sumar gente a la agrupación y cuántas personas hay hoy.
 * @returns {?JSX.Element}
 */
export default function DatosAgrupacion() {
  const [datos, setDatos] = useState(null);
  const [copiado, setCopiado] = useState(false);

  useEffect(() => {
    api('/membresias/mi-agrupacion').then((r) => setDatos(r.agrupacion)).catch(() => {});
  }, []);

  if (!datos) return null; // sin conexión o cargando: simplemente no se muestra

  /** Copia el código al portapapeles. */
  async function copiar() {
    try {
      await navigator.clipboard.writeText(datos.codigoInvitacion);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 2000);
    } catch {
      /* si el navegador no deja copiar, el código sigue visible para copiarlo a mano */
    }
  }

  return (
    <section className="rounded-2xl border border-lavanda bg-lav-clara px-4 py-3 space-y-1 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p>
          Código de invitación: <b className="font-mono text-tinta select-all">{datos.codigoInvitacion}</b>
        </p>
        <button onClick={copiar} className="rounded-full border border-tinta px-3 py-1 text-xs">
          {copiado ? '¡Copiado!' : 'Copiar'}
        </button>
      </div>
      <p className="text-xs text-gris">
        Pasáselo a quien quiera sumarse: lo ingresa al registrarse y la persona dueña aprueba el pedido en “Solicitudes”.
      </p>
      <p className="text-xs text-gris">
        En la agrupación hay <b className="text-tinta">{plural(datos.profesores, 'profesor', 'profesores')}</b> y{' '}
        <b className="text-tinta">{plural(datos.alumnos, 'alumno', 'alumnos')}</b>.
      </p>
    </section>
  );
}
