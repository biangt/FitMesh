/** @fileoverview Sesiones que marcaron los alumnos del profe. */

import { useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { filtrar } from '../utils/buscar.js';
import Buscador, { SinResultados } from './Buscador.jsx';
import SesionesPorMes from './SesionesPorMes.jsx';

/**
 * Pestaña "Seguimiento": lo que completaron y comentaron los alumnos del profe.
 * @returns {?JSX.Element}
 */
export default function Seguimiento() {
  const [lista, setLista] = useState(null);
  const [soloComentarios, setSolo] = useState(false);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');

  useEffect(() => {
    api(`/alumnos/seguimiento${soloComentarios ? '?soloComentarios=1' : ''}`)
      .then((d) => setLista(d.sesiones)).catch((e) => setError(e.message));
  }, [soloComentarios]);

  if (!lista) return error ? <p className="text-naranja text-sm">{error}</p> : null;
  const omitidas = lista.filter((s) => s.estado === 'omitida').length;
  const conComentario = lista.filter((s) => s.comentario).length;
  const visibles = filtrar(lista, q, (s) => [s.alumno, s.titulo, s.plan, s.comentario, s.estado === 'hecha' ? 'hecha' : 'omitida']);

  return (
    <div className="space-y-3 text-left">
      <p className="text-sm text-gris">Lo que tus alumnos completaron y comentaron (las últimas 60 sesiones).</p>
      <div className="flex flex-wrap items-center gap-3 text-xs text-gris">
        <span>Hechas: <b className="text-tinta">{lista.length - omitidas}</b></span>
        <span>Omitidas: <b className="text-tinta">{omitidas}</b></span>
        <span>Con comentario: <b className="text-tinta">{conComentario}</b></span>
        <label className="ml-auto flex items-center gap-1"><input type="checkbox" checked={soloComentarios} onChange={(e) => setSolo(e.target.checked)} /> Solo con comentarios</label>
      </div>
      {lista.length > 0 && <Buscador valor={q} alCambiar={setQ} placeholder="Buscar por alumno, plan, sesión o comentario" />}
      {lista.length > 0 && visibles.length === 0 && <SinResultados consulta={q} />}
      {lista.length === 0 && <p className="text-sm text-gris">Todavía no hay sesiones para mostrar.</p>}
      {visibles.length > 0 && <SesionesPorMes key={String(soloComentarios)} sesiones={visibles} conAlumno abrirTodo={!!q.trim()} />}
    </div>
  );
}
