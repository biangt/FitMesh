/** @fileoverview Tarjeta de una agrupación en el panel del superadmin, con sus acciones. */

import { useState } from 'react';
import { api } from '../services/api.js';
import { diasHasta, fechaCorta, usd } from '../utils/formato.js';
import Kpi from './Kpi.jsx';

/** Clases de estilo y textos de cada estado de agrupación. */
const campo = 'rounded-full border border-lavanda bg-lav-clara px-3 py-1.5 text-sm outline-none focus:border-violeta';
const boton = 'rounded-full border border-tinta px-4 py-1.5 text-sm';
const ESTADOS = {
  activa: ['Activa', 'bg-verde/30 text-tinta'],
  en_gracia: ['En gracia', 'bg-durazno text-tinta'],
  suspendida: ['Suspendida', 'bg-naranja text-white'],
};

/**
 * Una agrupación con todo lo que el superadmin puede hacer sobre ella.
 * @param {object} props
 * @param {object} props.a - Agrupación.
 * @param {object[]} props.planes - Planes de suscripción disponibles.
 * @param {function(): Promise<void>} props.alCambiar - Recarga la lista.
 * @returns {JSX.Element}
 */
export default function AgrupacionCard({ a, planes, alCambiar }) {
  const [panel, setPanel] = useState(null); // 'renovar' | 'plan' | 'cupos'
  const [error, setError] = useState('');
  const [hist, setHist] = useState(null);
  const [venceEl, setVenceEl] = useState(a.venceEl || '');
  const [planId, setPlanId] = useState('');
  const [cupo, setCupo] = useState({ cantidad: '', hasta: '', monto: '', nota: '' });
  const [etiqueta, color] = ESTADOS[a.estado];

  /**
   * Ejecuta una acción del superadmin sobre la agrupación.
   * @param {string} ruta - reactivar, suspender, renovar, plan o cupos.
   * @param {object} [body]
   */
  async function accion(ruta, body) {
    setError('');
    try {
      await api(`/agrupaciones/${a.id}/${ruta}`, { method: 'POST', body });
      setPanel(null);
      if (ruta === 'cupos') setCupo({ cantidad: '', hasta: '', monto: '', nota: '' });
      await alCambiar();
      if (ruta === 'cupos' || ruta === 'plan') setHist(await api(`/agrupaciones/${a.id}/historial`));
    } catch (e) {
      setError(e.message);
    }
  }

  /**
   * Abre o cierra un panel y, si hace falta, carga el historial.
   * @param {'renovar'|'plan'|'cupos'} nombre
   */
  async function abrir(nombre) {
    setError('');
    const nuevo = panel === nombre ? null : nombre;
    setPanel(nuevo);
    if (nuevo === 'cupos' || nuevo === 'plan') setHist(await api(`/agrupaciones/${a.id}/historial`).catch(() => null));
  }

  const llena = a.alumnosActivos >= a.limiteEfectivo;
  // El plan inmediatamente más grande, para avisar cuándo conviene subir de plan
  const siguiente = [...planes].sort((x, y) => x.maxAlumnos - y.maxAlumnos).find((p) => p.maxAlumnos > a.plan.maxAlumnos);
  const dias = a.venceEl ? diasHasta(a.venceEl) : null;
  const vencida = dias !== null && dias < 0;
  const textoVence = dias === null ? 'Sin fecha de vencimiento'
    : vencida ? `Venció el ${fechaCorta(a.venceEl)} (hace ${-dias} ${dias === -1 ? 'día' : 'días'})`
    : dias === 0 ? `Vence hoy (${fechaCorta(a.venceEl)})`
    : `Vence el ${fechaCorta(a.venceEl)} (en ${dias} ${dias === 1 ? 'día' : 'días'})`;
  const sugerido = Number(cupo.cantidad) > 0 ? Number(cupo.cantidad) * a.tarifaCupoExtra : null;
  return (
    <article className={`rounded-2xl border border-lavanda p-4 space-y-3 ${a.estado === 'suspendida' ? 'opacity-70' : ''}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="font-bold text-violeta">{a.nombre}{a.localidad && <span className="font-normal text-gris"> · {a.localidad}</span>}</h3>
          <p className="text-xs text-gris">Dueño: {a.dueno || `sin canjear (${a.duenoEmail || 'sin email'})`} · {a.profesoresActivos} {a.profesoresActivos === 1 ? 'profesor' : 'profesores'}</p>
        </div>
        <span className={`rounded-full px-3 py-0.5 text-xs font-semibold ${color}`}>{etiqueta}</span>
      </div>

      <p className={`text-xs ${vencida ? 'text-naranja font-medium' : 'text-gris'}`}>{textoVence}</p>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        <Kpi titulo="Plan" valor={a.plan.nombre} sub={`${usd(a.precioPlan)} por mes`} />
        <Kpi titulo="Alumnos" valor={`${a.alumnosActivos} / ${a.limiteEfectivo}`} barra={a.limiteEfectivo ? a.alumnosActivos / a.limiteEfectivo : 0}
          sub={llena ? 'Sin cupos libres' : `${a.limiteEfectivo - a.alumnosActivos} libres`} />
        <Kpi titulo="Cupos extra" valor={a.cuposExtra > 0 ? `+${a.cuposExtra}` : '—'} sub={a.cuposExtra > 0 ? `${usd(a.extrasMensual)} por mes` : 'Ninguno vigente'} />
        <Kpi titulo="Total por mes" valor={usd(a.totalMensual)} sub={a.extrasMensual > 0 ? `plan ${usd(a.precioPlan)} + extras ${usd(a.extrasMensual)}` : 'solo el plan'} resaltar />
      </div>
      {siguiente && a.extrasMensual > 0 && a.totalMensual >= siguiente.precio && (
        <p className="text-xs text-naranja">Con estos extras ya pagan {usd(a.totalMensual)}: les conviene el plan {siguiente.nombre} ({usd(siguiente.precio)} por {siguiente.maxAlumnos} alumnos).</p>
      )}

      <p className="text-xs text-gris">
        Código de invitación: <b className="font-mono text-tinta">{a.codigoInvitacion}</b>
        {a.codigoDueno && <> · Código de dueño (sin usar): <b className="font-mono text-tinta">{a.codigoDueno}</b></>}
      </p>

      <div className="flex flex-wrap gap-2">
        {a.estadoManual === 'suspendida'
          ? <button className={boton} onClick={() => accion('reactivar')}>Reactivar</button>
          : <button className={boton} onClick={() => accion('suspender')}>Suspender</button>}
        <button className={boton} onClick={() => abrir('renovar')}>Renovar</button>
        <button className={boton} onClick={() => abrir('plan')}>Cambiar plan</button>
        <button className={boton} onClick={() => abrir('cupos')}>Cupos extra</button>
      </div>
      {a.estado === 'suspendida' && a.estadoManual !== 'suspendida' && (
        <p className="text-xs text-naranja">Suspendida por vencimiento: renovala con una fecha nueva.</p>
      )}

      {panel === 'renovar' && (
        <div className="flex flex-wrap items-center gap-2">
          <input type="date" className={campo} value={venceEl} onChange={(e) => setVenceEl(e.target.value)} />
          <button className={boton} onClick={() => accion('renovar', { venceEl })}>Guardar nueva fecha</button>
        </div>
      )}

      {panel === 'plan' && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <select className={campo} value={planId} onChange={(e) => setPlanId(e.target.value)}>
              <option value="">Elegir plan…</option>
              {planes.filter((p) => p.id !== a.plan.id).map((p) => <option key={p.id} value={p.id}>{p.nombre} · {p.maxAlumnos} alumnos · {usd(p.precio)}/mes</option>)}
            </select>
            <button className={boton} onClick={() => accion('plan', { planId: Number(planId) })}>Cambiar</button>
          </div>
          {hist?.cambiosDePlan.length > 0 && (
            <p className="text-xs text-gris">Cambios anteriores: {hist.cambiosDePlan.map((c) => `${fechaCorta(c.fecha)} ${c.anterior || 'alta'} → ${c.nuevo}`).join(' · ')}</p>
          )}
        </div>
      )}

      {panel === 'cupos' && (
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <input className={campo} inputMode="numeric" placeholder="Cantidad de cupos" value={cupo.cantidad} onChange={(e) => setCupo({ ...cupo, cantidad: e.target.value })} />
            <label className="text-xs text-gris">Vigente hasta
              <input type="date" className={`${campo} w-full`} value={cupo.hasta} onChange={(e) => setCupo({ ...cupo, hasta: e.target.value })} />
            </label>
            <input className={campo} inputMode="decimal" placeholder="USD por mes acordados (opcional)" value={cupo.monto} onChange={(e) => setCupo({ ...cupo, monto: e.target.value })} />
            <input className={campo} placeholder="Nota privada (opcional)" value={cupo.nota} onChange={(e) => setCupo({ ...cupo, nota: e.target.value })} />
          </div>
          <p className="text-xs text-gris">
            Tarifa del plan {a.plan.nombre}: {usd(a.tarifaCupoExtra)} por cupo por mes.
            {sugerido !== null && <> Para {cupo.cantidad} cupos: <b className="text-tinta">{usd(sugerido)} por mes</b>{cupo.monto ? ' (se usa el monto que escribiste)' : ' (se usa si dejás el monto vacío)'}.</>}
          </p>
          <button className={boton} onClick={() => accion('cupos', cupo)}>Agregar cupos desde hoy</button>
          {hist?.cupos.length > 0 && (
            <ul className="text-xs text-gris space-y-0.5">
              {hist.cupos.map((c) => (
                <li key={c.id}>{c.vigente ? '● ' : '○ '}+{c.cantidad} hasta {fechaCorta(c.hasta)}{` · ${usd(c.montoMensual)}/mes${c.monto !== null ? ' (acordado)' : ''}`}{c.nota && ` · ${c.nota}`}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      {error && <p className="text-naranja text-sm">{error}</p>}
    </article>
  );
}
