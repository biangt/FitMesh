/** @fileoverview Formulario de alta de una agrupación. */

import { useState } from 'react';
import { api } from '../services/api.js';
import { estiloBoton } from './AuthLayout.jsx';

/** Clases de los campos del formulario. */
const campo = 'w-full rounded-full border border-lavanda bg-lav-clara px-4 py-2.5 outline-none focus:border-violeta';

/**
 * Alta de una agrupación para un cliente que todavía no se registró.
 * Al crearla se muestran los dos códigos (arriba, fuera del formulario): el del dueño (un solo uso) y el de invitación.
 * @param {object} props
 * @param {object[]} props.planes
 * @param {function(): void} props.alCrear
 * @returns {JSX.Element}
 */
export default function NuevaAgrupacion({ planes, alCrear }) {
  const [f, setF] = useState({ nombre: '', localidad: '', duenoEmail: '', planId: '', venceEl: '' });
  const [error, setError] = useState('');
  const [creada, setCreada] = useState(null);
  /** Devuelve el onChange de un campo del formulario. */
  const poner = (k) => (e) => setF({ ...f, [k]: e.target.value });

  /** @param {React.FormEvent} e */
  async function enviar(e) {
    e.preventDefault();
    setError('');
    try {
      const d = await api('/agrupaciones', { method: 'POST', body: { ...f, planId: Number(f.planId) } });
      setCreada(d.agrupacion);
      setF({ nombre: '', localidad: '', duenoEmail: '', planId: '', venceEl: '' });
      alCrear();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="space-y-3">
      {/* El aviso va APARTE del formulario (arriba), para que no parezca parte de él */}
      {creada && (
        <div role="status" className="rounded-2xl border border-verde bg-white p-4 text-sm space-y-1">
          <div className="flex items-start justify-between gap-2">
            <p className="font-semibold text-violeta">Creada: {creada.nombre}</p>
            <button type="button" onClick={() => setCreada(null)} className="rounded-full border border-tinta px-3 py-0.5 text-xs">Cerrar</button>
          </div>
          <p>Código del dueño (un solo uso, se lo pasás a {creada.duenoEmail}): <b className="font-mono">{creada.codigoDueno}</b></p>
          <p>Código de invitación (alumnos y profes): <b className="font-mono">{creada.codigoInvitacion}</b></p>
        </div>
      )}
      <div className="rounded-2xl border border-lavanda bg-lav-fondo p-4">
        <form onSubmit={enviar} className="space-y-2">
          <input className={campo} placeholder="Nombre de la agrupación" value={f.nombre} onChange={poner('nombre')} />
          <input className={campo} placeholder="Localidad (opcional)" value={f.localidad} onChange={poner('localidad')} />
          <input className={campo} type="email" placeholder="Email de la persona dueña" value={f.duenoEmail} onChange={poner('duenoEmail')} />
          <div className="grid grid-cols-2 gap-2">
            <select className={campo} value={f.planId} onChange={poner('planId')}>
              <option value="">Plan…</option>
              {planes.map((p) => <option key={p.id} value={p.id}>{p.nombre} · {p.maxAlumnos} alumnos · USD {p.precio}/mes</option>)}
            </select>
            <label className="text-xs text-gris block">Vence el
              <input className={campo} type="date" value={f.venceEl} onChange={poner('venceEl')} />
            </label>
          </div>
          {error && <p className="text-naranja text-sm">{error}</p>}
          <button className={estiloBoton}>Crear agrupación</button>
        </form>
      </div>
    </div>
  );
}
