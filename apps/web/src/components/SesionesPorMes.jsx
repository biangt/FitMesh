/** @fileoverview Sesiones agrupadas por mes. */

import { useState } from 'react';
import { fechaCorta, mesYAnio } from '../utils/formato.js';

/**
 * Agrupa las sesiones por mes (las más nuevas primero). Solo el mes más reciente viene abierto,
 * y cada mes cerrado muestra un resumen, así el profe no ve una lista interminable.
 * @param {object} props
 * @param {object[]} props.sesiones
 * @param {boolean} [props.conAlumno=false] - Muestra el nombre del alumno.
 * @param {boolean} [props.abrirTodo=false]
 * @returns {JSX.Element}
 */
export default function SesionesPorMes({ sesiones, conAlumno = false, abrirTodo = false }) {
  const grupos = [];
  for (const s of sesiones) {
    const mes = s.fecha.slice(0, 7);
    let g = grupos.find((x) => x.mes === mes);
    if (!g) grupos.push((g = { mes, items: [] }));
    g.items.push(s);
  }
  const [abiertos, setAbiertos] = useState(() => new Set(grupos.length ? [grupos[0].mes] : []));
  /**
   * Abre o cierra un mes.
   * @param {string} mes
   */
  const alternar = (mes) => {
    const n = new Set(abiertos);
    n.has(mes) ? n.delete(mes) : n.add(mes);
    setAbiertos(n);
  };

  return (
    <div className="space-y-2">
      {grupos.map((g) => {
        const hechas = g.items.filter((s) => s.estado === 'hecha').length;
        const comentarios = g.items.filter((s) => s.comentario).length;
        const abierto = abrirTodo || abiertos.has(g.mes);
        return (
          <div key={g.mes} className="rounded-2xl border border-lavanda overflow-hidden">
            <button type="button" onClick={() => alternar(g.mes)} aria-expanded={abierto}
              className="w-full flex items-center justify-between gap-2 bg-lav-clara px-4 py-2.5 text-left">
              <span className="font-semibold text-violeta">{mesYAnio(g.mes + '-01')}</span>
              <span className="text-xs text-gris">
                {hechas} {hechas === 1 ? 'hecha' : 'hechas'} · {g.items.length - hechas} omitidas{comentarios > 0 && ` · ${comentarios} con comentario`} {abierto ? '▲' : '▼'}
              </span>
            </button>
            {abierto && (
              <div className="space-y-2 p-2">
                {g.items.map((s) => <FilaSesion key={s.id} s={s} alumno={conAlumno ? s.alumno : undefined} />)}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

/**
 * Una sesión marcada, con su comentario.
 * @param {object} props
 * @param {object} props.s - Sesión.
 * @param {string} [props.alumno]
 * @returns {JSX.Element}
 */
export function FilaSesion({ s, alumno }) {
  return (
    <div className="rounded-2xl border border-lavanda bg-white p-3 text-sm">
      <div className="flex items-center justify-between gap-2">
        <span>
          {alumno && <b>{alumno} · </b>}
          <b>{fechaCorta(s.fecha)}</b> · Sem. {s.semana}, Día {s.dia}{s.titulo && ` · ${s.titulo}`}
        </span>
        <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs ${s.estado === 'hecha' ? 'bg-verde' : 'bg-durazno'}`}>{s.estado === 'hecha' ? 'Hecha' : 'Omitida'}</span>
      </div>
      {s.comentario && <p className="text-gris italic mt-1">“{s.comentario}”</p>}
    </div>
  );
}
