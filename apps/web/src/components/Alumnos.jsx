/** @fileoverview Lista de alumnos del profe según la vista elegida. */

import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { filtrar } from '../utils/buscar.js';
import BarraProgreso from './BarraProgreso.jsx';
import Buscador, { SinResultados } from './Buscador.jsx';
import { useConfirmar } from './Confirmar.jsx';
import FichaAlumno from './FichaAlumno.jsx';
import PlanAlumno from './PlanAlumno.jsx';

/**
 * Lista de alumnos. vista="mios" (los del profesor), "sin-asignar" (panel general) o "archivados".
 * @param {object} props
 * @param {'mios'|'sin-asignar'|'archivados'} props.vista
 * @returns {?JSX.Element}
 */
export default function Alumnos({ vista }) {
  const [lista, setLista] = useState(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [conPlan, setConPlan] = useState(null); // alumno cuyo plan se está viendo
  const [conFicha, setConFicha] = useState(null); // alumno cuya ficha se está viendo
  const [confirmar, dialogo] = useConfirmar();

  /** Pide la lista de alumnos a la API. */
  const cargar = useCallback(async () => {
    try {
      setLista((await api(`/alumnos?vista=${vista}`)).alumnos);
    } catch (e) {
      setError(e.message);
    }
  }, [vista]);

  useEffect(() => { setLista(null); cargar(); }, [cargar]);

  /**
   * Ejecuta una acción sobre un alumno y recarga la lista.
   * @param {number} id
   * @param {string} ruta
   * @param {object} [body]
   */
  async function accion(id, ruta, body) {
    setError('');
    try {
      await api(`/alumnos/${id}/${ruta}`, { method: 'POST', body });
      await cargar();
    } catch (e) {
      setError(e.message);
      cargar();
    }
  }

  /**
   * Pide confirmación antes de archivar.
   * @param {object} a - Alumno.
   */
  async function archivar(a) {
    const ok = await confirmar({
      titulo: `¿Archivar a ${a.nombre}?`,
      texto: 'Deja de verse en las pantallas principales y no ocupa cupo de la agrupación. No se borra nada: lo podés desarchivar desde la pestaña "Archivados".',
      boton: 'Archivar',
    });
    if (ok) accion(a.id, 'archivar');
  }

  if (conPlan) return <PlanAlumno alumno={conPlan} alVolver={() => { setConPlan(null); cargar(); }} />;
  if (conFicha) {
    return (
      <FichaAlumno alumno={conFicha} alVolver={() => { setConFicha(null); cargar(); }}
        alAbrirPlanes={() => { setConPlan(conFicha); setConFicha(null); }} />
    );
  }
  if (!lista) return error ? <p className="text-naranja text-sm">{error}</p> : null;
  const btn = 'rounded-full px-3 py-1 text-xs font-medium border border-tinta';
  const visibles = filtrar(lista, q, (a) => [a.nombre, a.email, a.plan?.nombre]);

  return (
    <div className="space-y-2">
      {dialogo}
      {vista === 'archivados' && lista.length > 0 && (
        <p className="text-xs text-gris">Los archivados no ocupan cupo. Para volver a verlos en las pantallas principales, desarchivalos (hace falta un cupo libre).</p>
      )}
      {error && <p className="text-naranja text-sm">{error}</p>}
      {lista.length === 0 && (
        <p className="text-gris text-sm">
          {vista === 'mios' ? 'Todavía no tenés alumnos. Asignate alguno desde "Sin asignar".'
            : vista === 'archivados' ? 'No hay alumnos archivados.' : 'No hay alumnos sin asignar.'}
        </p>
      )}
      {lista.length > 0 && <Buscador valor={q} alCambiar={setQ} placeholder="Buscar alumno por nombre, email o plan" />}
      {lista.length > 0 && visibles.length === 0 && <SinResultados consulta={q} />}
      {visibles.map((a) => (
        <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-lavanda bg-lav-clara p-3">
          <div className="text-sm">
            <b>{a.nombre}</b><br /><span className="text-gris">{a.email}</span>
            {vista === 'archivados' && (
              <><br /><span className="text-xs text-violeta">Archivado el {a.archivadoEn?.split('-').reverse().join('/')} · {a.entrenadorNombre ? `Profe: ${a.entrenadorNombre}` : 'Sin profe'}</span></>
            )}
            {vista === 'mios' && (
              <><br /><span className="text-xs text-violeta">{a.plan ? (a.plan.situacion === 'en_curso' ? `${a.plan.nombre} · Semana ${a.plan.semana}/4` : `${a.plan.nombre} · programado`) : 'Sin plan'}</span>
              {a.plan?.progreso && <><br /><BarraProgreso progreso={a.plan.progreso} compacto /></>}</>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {vista === 'archivados' ? (
              <button onClick={() => accion(a.id, 'desarchivar')} className={`${btn} bg-verde`}>Desarchivar</button>
            ) : vista === 'mios' ? (
              <>
                <button
                  onClick={() => accion(a.id, 'cuota', { estado: a.cuotaEstado === 'al_dia' ? 'vencida' : 'al_dia' })}
                  className={`${btn} ${a.cuotaEstado === 'al_dia' ? 'bg-verde' : 'bg-durazno'}`}
                  title="Tocá para cambiar"
                >
                  Cuota: {a.cuotaEstado === 'al_dia' ? 'al día' : 'vencida'}
                </button>
                <button onClick={() => setConFicha(a)} className={`${btn} bg-durazno`}>Ficha</button>
                <button onClick={() => setConPlan(a)} className={`${btn} bg-lavanda`}>Plan</button>
                <button onClick={() => accion(a.id, 'soltar')} className={btn}>Desvincular</button>
                <button onClick={() => archivar(a)} className={btn}>Archivar</button>
              </>
            ) : (
              <>
                <button onClick={() => accion(a.id, 'asignarme')} className={`${btn} bg-verde`}>Asignármelo</button>
                <button onClick={() => archivar(a)} className={btn}>Archivar</button>
              </>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
