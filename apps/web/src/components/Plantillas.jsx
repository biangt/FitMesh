/** @fileoverview Listado y creación de plantillas. */

import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { filtrar } from '../utils/buscar.js';
import { estiloInput } from './AuthLayout.jsx';
import Buscador, { SinResultados } from './Buscador.jsx';
import { useConfirmar } from './Confirmar.jsx';
import PlantillaEditor from './PlantillaEditor.jsx';

/**
 * Lista de plantillas de la agrupación; al elegir una se abre el editor.
 * @returns {?JSX.Element}
 */
export default function Plantillas() {
  const [lista, setLista] = useState(null);
  const [abierta, setAbierta] = useState(null);
  const [nombre, setNombre] = useState('');
  const [error, setError] = useState('');
  const [confirmar, dialogo] = useConfirmar();
  const [q, setQ] = useState('');

  /** Pide las plantillas a la API. */
  const cargar = useCallback(async () => {
    try {
      setLista((await api('/plantillas')).plantillas);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  /** @param {React.FormEvent} e */
  async function crear(e) {
    e.preventDefault();
    setError('');
    try {
      const { id } = await api('/plantillas', { method: 'POST', body: { nombre } });
      setNombre('');
      setAbierta(id);
    } catch (err) {
      setError(err.message);
    }
  }

  /**
   * Pide confirmación y borra la plantilla.
   * @param {object} p - Plantilla.
   */
  async function eliminar(p) {
    if (!await confirmar({ titulo: `¿Eliminar la plantilla "${p.nombre}"?`, texto: 'Los planes ya asignados no se borran.', boton: 'Eliminar', peligro: true })) return;
    try {
      await api(`/plantillas/${p.id}`, { method: 'DELETE' });
      await cargar();
    } catch (err) {
      setError(err.message);
    }
  }

  if (abierta) return <PlantillaEditor id={abierta} alVolver={() => { setAbierta(null); cargar(); }} />;
  if (!lista) return error ? <p className="text-naranja text-sm">{error}</p> : null;

  const btn = 'rounded-full px-3 py-1 text-xs font-medium border border-tinta';
  const visibles = filtrar(lista, q, (p) => [p.nombre, p.creador]);
  return (
    <div className="space-y-4 text-left">
      {dialogo}
      <p className="text-sm text-gris">Reutilizá planes para varios alumnos. Al asignar una plantilla se crea una copia individual.</p>
      <form onSubmit={crear} className="flex gap-2">
        <input className={estiloInput} placeholder="Nombre de la nueva plantilla" value={nombre} onChange={(e) => setNombre(e.target.value)} required />
        <button className="rounded-full bg-naranja text-white font-semibold px-5 shrink-0">Nueva</button>
      </form>
      {error && <p className="text-naranja text-sm">{error}</p>}
      {lista.length === 0 && <p className="text-sm text-gris">Todavía no hay plantillas.</p>}
      {lista.length > 0 && <Buscador valor={q} alCambiar={setQ} placeholder="Buscar plantilla por nombre o creador" />}
      {lista.length > 0 && visibles.length === 0 && <SinResultados consulta={q} />}
      {visibles.map((p) => (
        <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-lavanda bg-lav-clara p-3">
          <div className="text-sm">
            <b>{p.nombre}</b><br />
            <span className="text-gris">{p.semanas} semanas · {p.usos} {p.usos === 1 ? 'alumno' : 'alumnos'} · de {p.creador}</span>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setAbierta(p.id)} className={`${btn} bg-verde`}>{p.puedeEditar ? 'Editar' : 'Ver'}</button>
            {p.puedeEditar && <button onClick={() => eliminar(p)} className={btn}>Eliminar</button>}
          </div>
        </div>
      ))}
    </div>
  );
}
