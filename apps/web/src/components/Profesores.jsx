/** @fileoverview Lista de profesores de la agrupación. */

import { useEffect, useState } from 'react';
import { api } from '../services/api.js';

/** Elige singular o plural según la cantidad. */
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

/**
 * Pestaña "Profesores": todos los profes de la agrupación, con cuántos alumnos tiene cada uno.
 * @returns {JSX.Element}
 */
export default function Profesores() {
  const [lista, setLista] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/membresias/profesores').then((r) => setLista(r.profesores)).catch((e) => setError(e.message));
  }, []);

  if (error) return <p className="text-naranja text-sm">{error}</p>;
  if (!lista) return <p className="text-sm text-gris">Cargando…</p>;

  return (
    <div className="space-y-3 text-left">
      <h2 className="font-semibold text-violeta">Profesores de la agrupación ({lista.length})</h2>
      <ul className="space-y-2">
        {lista.map((p) => (
          <li key={p.id} className="flex items-center justify-between gap-3 rounded-2xl border border-lavanda bg-white px-4 py-3">
            <div className="min-w-0">
              <p className="font-medium truncate">
                {p.nombre}
                {p.soyYo && <span className="ml-2 text-xs text-gris font-normal">(vos)</span>}
              </p>
              {p.esDueno && <span className="text-xs rounded-full bg-lav-clara border border-lavanda px-2 py-0.5">Dueño</span>}
            </div>
            <p className="shrink-0 text-sm text-violeta font-medium">{plural(p.alumnos, 'alumno', 'alumnos')}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
