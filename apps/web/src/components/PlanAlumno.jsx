/** @fileoverview Planes de un alumno: listado y creación desde una plantilla. */

import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api.js';
import BarraProgreso from './BarraProgreso.jsx';
import PlantillaEditor from './PlantillaEditor.jsx';

/** Secciones de la lista: [situacion, título]. */
const SECCIONES = [
  ['en_curso', 'En curso'],
  ['programado', 'Programados'],
  ['borrador', 'Borradores'],
  ['terminado', 'Anteriores'],
];

/** AAAA-MM-DD a DD/MM/AAAA. */
const fmt = (f) => (f ? f.split('-').reverse().join('/') : '');

/**
 * Planes de un alumno: en curso, programados, borradores y anteriores. Desde acá se abre uno o se crea uno nuevo.
 * @param {object} props
 * @param {{id: number, nombre: string}} props.alumno
 * @param {function(): void} props.alVolver
 * @returns {?JSX.Element}
 */
export default function PlanAlumno({ alumno, alVolver }) {
  const [datos, setDatos] = useState(null); // { alumno, planes, sugerenciaInicio }
  const [plantillas, setPlantillas] = useState([]);
  const [elegida, setElegida] = useState('');
  const [abierto, setAbierto] = useState(null); // id del plan que se está editando
  const [error, setError] = useState('');

  /** Pide a la vez los planes del alumno y las plantillas. */
  const cargar = useCallback(async () => {
    try {
      const [d, p] = await Promise.all([api(`/planes/alumno/${alumno.id}`), api('/plantillas')]);
      setDatos(d);
      setPlantillas(p.plantillas);
      setElegida((actual) => actual || p.plantillas[0]?.id || '');
    } catch (e) {
      setError(e.message);
    }
  }, [alumno.id]);

  useEffect(() => { cargar(); }, [cargar]);

  /**
   * Crea un plan copiando la plantilla elegida y lo abre.
   * @param {React.FormEvent} e
   */
  async function crear(e) {
    e.preventDefault();
    setError('');
    try {
      const { plan } = await api(`/planes/alumno/${alumno.id}`, { method: 'POST', body: { plantillaId: Number(elegida) } });
      setAbierto(plan.id);
    } catch (err) {
      setError(err.message);
    }
  }

  if (abierto) {
    return (
      <PlantillaEditor key={abierto} id={abierto} base="/planes" clave="plan" fechaSugerida={datos?.sugerenciaInicio}
        alVolver={() => { setAbierto(null); cargar(); }} />
    );
  }
  if (!datos) return error ? <p className="text-naranja text-sm">{error}</p> : null;

  return (
    <div className="space-y-4 text-left">
      <button onClick={alVolver} className="text-sm text-gris underline">← Volver a mis alumnos</button>
      <h2 className="font-semibold text-violeta">Planes de {alumno.nombre}</h2>

      {SECCIONES.map(([clave, titulo]) => {
        const items = datos.planes.filter((p) => p.situacion === clave);
        if (!items.length) return null;
        return (
          <section key={clave} className="space-y-2">
            <h3 className="text-sm font-medium text-gris">{titulo}</h3>
            {items.map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-2 rounded-2xl border border-lavanda bg-lav-clara p-3">
                <div className="text-sm min-w-0 flex-1 space-y-1">
                  <div><b>{p.nombre}</b><br />
                  <span className="text-gris">{p.fechaInicio ? `${fmt(p.fechaInicio)} al ${fmt(p.fechaFin)}` : 'Sin fecha de inicio'}</span></div>
                  <BarraProgreso progreso={p.progreso} />
                </div>
                <button onClick={() => setAbierto(p.id)} className="rounded-full px-3 py-1 text-xs font-medium border border-tinta bg-verde">
                  {clave === 'terminado' ? 'Ver' : 'Abrir'}
                </button>
              </div>
            ))}
          </section>
        );
      })}
      {datos.planes.length === 0 && <p className="text-sm text-gris">Todavía no tiene planes.</p>}

      <form onSubmit={crear} className="space-y-2 rounded-2xl border border-lavanda p-3">
        <h3 className="text-sm font-medium text-violeta">Nuevo plan</h3>
        <p className="text-xs text-gris">Se crea una copia de la plantilla solo para este alumno.</p>
        {(() => {
          // Aviso previo: un alumno no puede tener dos planes a la vez
          const vigentes = datos.planes.filter((p) => ['en_curso', 'programado'].includes(p.situacion));
          if (!vigentes.length) return null;
          const actual = vigentes.find((p) => p.situacion === 'en_curso') || vigentes[0];
          return (
            <p className="rounded-xl bg-durazno px-3 py-2 text-xs">
              {actual.situacion === 'en_curso' ? `Ya tiene "${actual.nombre}" en curso` : `Ya tiene "${actual.nombre}" programado`} hasta el {fmt(actual.fechaFin)}.
              Un alumno no puede tener dos planes a la vez: el nuevo se propone desde el {fmt(datos.sugerenciaInicio)}, y si querés otra cosa te ofrecemos finalizar o cancelar el actual.
            </p>
          );
        })()}
        {plantillas.length === 0 ? (
          <p className="text-sm">Primero armá una plantilla en la pestaña "Plantillas".</p>
        ) : (
          <div className="flex gap-2">
            <select className="flex-1 rounded-full border border-lavanda bg-lav-clara px-4 py-2.5" value={elegida} onChange={(e) => setElegida(e.target.value)}>
              {plantillas.map((p) => <option key={p.id} value={p.id}>{p.nombre}</option>)}
            </select>
            <button className="rounded-full bg-naranja text-white font-semibold px-5">Crear plan</button>
          </div>
        )}
      </form>
      {error && <p className="text-naranja text-sm">{error}</p>}
    </div>
  );
}
