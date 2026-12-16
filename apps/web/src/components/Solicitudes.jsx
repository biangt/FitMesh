/** @fileoverview Solicitudes de ingreso pendientes. */

import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { filtrar } from '../utils/buscar.js';
import { useActualizarCada } from '../utils/useActualizarCada.js';
import Buscador, { SinResultados } from './Buscador.jsx';

/**
 * Lista de pedidos de ingreso. Solo la ve (y la API solo la permite) la persona dueña.
 * @returns {?JSX.Element}
 */
export default function Solicitudes() {
  const [lista, setLista] = useState(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');

  /**
   * silencioso = consulta automática de fondo: si falla (ej: sin señal un instante) no mostramos error
   * @param {boolean} [silencioso=false]
   */
  const cargar = useCallback(async (silencioso = false) => {
    try {
      setLista((await api('/membresias/pendientes')).solicitudes);
    } catch (e) {
      if (!silencioso) setError(e.message);
    }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);
  useActualizarCada(() => cargar(true)); // las solicitudes nuevas aparecen solas

  /**
   * Aprueba o rechaza una solicitud.
   * @param {number} id
   * @param {'aprobar'|'rechazar'} accion
   * @param {object} [body]
   */
  async function resolver(id, accion, body) {
    setError('');
    try {
      await api(`/membresias/${id}/${accion}`, { method: 'POST', body });
      await cargar();
    } catch (e) {
      setError(e.message);
    }
  }

  if (!lista) return error ? <p className="text-naranja text-sm">{error}</p> : null;

  const btn = 'rounded-full px-3 py-1 text-xs font-medium border';
  const visibles = filtrar(lista, q, (s) => [s.nombre, s.email, s.rol === 'atleta' ? 'alumno' : 'profesor']);
  return (
    <section className="text-left space-y-2">
      <h2 className="font-semibold text-violeta">Solicitudes de ingreso ({lista.length})</h2>
      {error && <p className="text-naranja text-sm">{error}</p>}
      {lista.length === 0 && <p className="text-gris text-sm">No hay solicitudes pendientes.</p>}
      {lista.length > 0 && <Buscador valor={q} alCambiar={setQ} placeholder="Buscar por nombre, email o tipo (alumno/profesor)" />}
      {lista.length > 0 && visibles.length === 0 && <SinResultados consulta={q} />}
      {visibles.map((s) => (
        <div key={s.id} className="rounded-2xl border border-lavanda bg-lav-clara p-3 space-y-2">
          <p className="text-sm"><b>{s.nombre}</b> · {s.rol === 'atleta' ? 'alumno' : 'profesor'}<br /><span className="text-gris">{s.email}</span></p>
          <div className="flex flex-wrap gap-2">
            {s.rol === 'atleta' ? (
              <>
                <button className={`${btn} bg-verde border-tinta`} onClick={() => resolver(s.id, 'aprobar', { asignarmela: true })}>Aprobar y asignármelo</button>
                <button className={`${btn} border-tinta`} onClick={() => resolver(s.id, 'aprobar', { asignarmela: false })}>Aprobar sin asignar</button>
              </>
            ) : (
              <button className={`${btn} bg-verde border-tinta`} onClick={() => resolver(s.id, 'aprobar', {})}>Aprobar</button>
            )}
            <button className={`${btn} border-naranja text-naranja`} onClick={() => resolver(s.id, 'rechazar')}>Rechazar</button>
          </div>
        </div>
      ))}
    </section>
  );
}
