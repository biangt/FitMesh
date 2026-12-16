/** @fileoverview Historial de sesiones del alumno. */

import { useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { filtrar } from '../utils/buscar.js';
import { fechaCorta, mesYAnio } from '../utils/formato.js';
import Buscador, { SinResultados } from './Buscador.jsx';

/**
 * Pestaña "Historial": las sesiones ya marcadas, agrupadas por mes, con los comentarios.
 * @returns {?JSX.Element}
 */
export default function Historial() {
  const [lista, setLista] = useState(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');

  useEffect(() => {
    api('/mi/historial').then((d) => setLista(d.sesiones)).catch((e) => setError(e.message));
  }, []);

  if (!lista) return error ? <p className="text-naranja text-sm">{error}</p> : null;
  if (lista.length === 0) return <p className="text-sm text-gris text-center py-6">Todavía no marcaste ninguna sesión.</p>;

  // Agrupa por mes manteniendo el orden (la API ya manda lo más nuevo primero)
  const meses = [];
  const visibles = filtrar(lista, q, (s) => [s.titulo, s.comentario, mesYAnio(s.fecha), fechaCorta(s.fecha), s.estado === 'hecha' ? 'hecha' : 'omitida']);
  for (const s of visibles) {
    const mes = mesYAnio(s.fecha);
    let grupo = meses.find((g) => g.mes === mes);
    if (!grupo) meses.push((grupo = { mes, items: [] }));
    grupo.items.push(s);
  }

  return (
    <div className="space-y-4 text-left">
      <p className="text-sm text-gris">Tus sesiones y comentarios.</p>
      <Buscador valor={q} alCambiar={setQ} placeholder="Buscar por mes, sesión o comentario" />
      {visibles.length === 0 && <SinResultados consulta={q} />}
      {meses.map((g) => (
        <section key={g.mes} className="space-y-2">
          <h3 className="text-sm font-semibold text-violeta">{g.mes}</h3>
          {g.items.map((s) => (
            <div key={s.id} className="rounded-2xl border border-lavanda bg-white p-3 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span><b>{fechaCorta(s.fecha)}</b> · Sem. {s.semana}, Día {s.dia}{s.titulo && ` · ${s.titulo}`}</span>
                <span className={`rounded-full px-2.5 py-0.5 text-xs ${s.estado === 'hecha' ? 'bg-verde' : 'bg-durazno'}`}>{s.estado === 'hecha' ? 'Hecha' : 'Omitida'}</span>
              </div>
              {s.comentario && <p className="text-gris italic mt-1">“{s.comentario}”</p>}
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}
