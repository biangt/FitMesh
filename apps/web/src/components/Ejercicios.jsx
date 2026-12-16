/** @fileoverview Catálogo de ejercicios de la agrupación. */

import { useCallback, useEffect, useState } from 'react';
import { estiloBoton, estiloInput } from './AuthLayout.jsx';
import { api } from '../services/api.js';
import { filtrar } from '../utils/buscar.js';
import Buscador, { SinResultados } from './Buscador.jsx';

/** Pares [clave, título visible]. */
const CATEGORIAS = [
  ['correr', 'Correr'],
  ['complementario', 'Complementarios'],
  ['fuerza', 'Fuerza para corredores'],
];

/**
 * Biblioteca de ejercicios de la agrupación: se usan para armar las plantillas de plan.
 * @returns {?JSX.Element}
 */
export default function Ejercicios() {
  const [lista, setLista] = useState(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [nuevo, setNuevo] = useState({ nombre: '', categoria: 'correr', descripcion: '' });

  /** Pide los ejercicios a la API. */
  const cargar = useCallback(async () => {
    try {
      setLista((await api('/ejercicios')).ejercicios);
    } catch (e) {
      setError(e.message);
    }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  /**
   * Crea un ejercicio con los datos del formulario.
   * @param {React.FormEvent} e
   */
  async function agregar(e) {
    e.preventDefault();
    setError('');
    try {
      await api('/ejercicios', { method: 'POST', body: nuevo });
      setNuevo({ nombre: '', categoria: nuevo.categoria, descripcion: '' });
      await cargar();
    } catch (err) {
      setError(err.message);
    }
  }

  /** @param {number} id */
  async function archivar(id) {
    setError('');
    try {
      await api(`/ejercicios/${id}`, { method: 'DELETE' });
      await cargar();
    } catch (err) {
      setError(err.message);
    }
  }

  if (!lista) return error ? <p className="text-naranja text-sm">{error}</p> : null;
  /** Título visible de una categoría. */
  const tituloDe = (c) => CATEGORIAS.find(([v]) => v === c)?.[1];
  const visibles = filtrar(lista, q, (x) => [x.nombre, x.descripcion, tituloDe(x.categoria)]);

  return (
    <div className="space-y-5 text-left">
      <form onSubmit={agregar} className="space-y-2 rounded-2xl border border-lavanda bg-lav-clara p-3">
        <h2 className="font-semibold text-violeta">Nuevo ejercicio</h2>
        <div className="grid sm:grid-cols-2 gap-2">
          <input className={estiloInput} placeholder="Nombre" value={nuevo.nombre} onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })} required />
          <select className={estiloInput} value={nuevo.categoria} onChange={(e) => setNuevo({ ...nuevo, categoria: e.target.value })}>
            {CATEGORIAS.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
          </select>
        </div>
        <input className={estiloInput} placeholder="Descripción (opcional)" value={nuevo.descripcion} onChange={(e) => setNuevo({ ...nuevo, descripcion: e.target.value })} />
        <button className={estiloBoton}>Agregar</button>
      </form>
      {error && <p className="text-naranja text-sm">{error}</p>}
      {lista.length > 0 && <Buscador valor={q} alCambiar={setQ} placeholder="Buscar ejercicio por nombre o descripción" />}
      {lista.length > 0 && visibles.length === 0 && <SinResultados consulta={q} />}

      {CATEGORIAS.map(([clave, titulo]) => {
        const items = visibles.filter((x) => x.categoria === clave);
        if (!items.length) return null;
        return (
          <section key={clave} className="space-y-2">
            <h2 className="font-semibold text-violeta">{titulo}</h2>
            {items.map((x) => (
              <div key={x.id} className="flex items-center justify-between gap-2 rounded-2xl border border-lavanda p-3">
                <div className="text-sm">
                  <b>{x.nombre}</b>
                  {x.descripcion && <><br /><span className="text-gris">{x.descripcion}</span></>}
                </div>
                <button onClick={() => archivar(x.id)} className="rounded-full px-3 py-1 text-xs border border-tinta shrink-0">Archivar</button>
              </div>
            ))}
          </section>
        );
      })}
    </div>
  );
}
