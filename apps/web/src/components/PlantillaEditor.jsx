/** @fileoverview Editor de plantillas y de planes de alumnos. */

import { useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { estiloBoton, estiloInput, estiloTextarea } from './AuthLayout.jsx';
import { useConfirmar } from './Confirmar.jsx';

/** AAAA-MM-DD a DD/MM/AAAA. */
const fmtFecha = (f) => (f ? f.split('-').reverse().join('/') : '');
/** Día nuevo, sin ejercicios. */
const diaVacio = () => ({ titulo: '', esDescanso: false, bloques: [] });
/**
 * Bloque de ejercicio nuevo.
 * @param {number} ejercicioId
 */
const bloqueVacio = (ejercicioId) => ({
  ejercicioId, series: '', cantidad: '', unidad: 'min', descansoSeg: '', intensidad: '', indicaciones: '',
});
const chico = 'rounded-xl border border-lavanda bg-white px-2 py-1.5 text-sm outline-none focus:border-violeta w-full';

/**
 * Texto visible de cada situación de un plan.
 * Editor de una plantilla: 4 semanas, cada una con sus días ("Día 1", "Día 2"...) y bloques de ejercicios.
 */
const ETIQUETAS = { borrador: 'Borrador', programado: 'Programado', en_curso: 'En curso', terminado: 'Terminado', finalizado: 'Finalizado', cancelado: 'Cancelado' };

/**
 * @param {object} props
 * @param {number} props.id - Plantilla o plan a editar.
 * @param {function(): void} props.alVolver
 * @param {string} [props.base='/plantillas'] - Ruta de la API.
 * @param {string} [props.clave='plantilla'] - Nombre del objeto en la respuesta.
 * @param {string} [props.fechaSugerida]
 * @returns {?JSX.Element}
 */
export default function PlantillaEditor({ id, alVolver, base = '/plantillas', clave = 'plantilla', fechaSugerida }) {
  const [plan, setPlan] = useState(null);
  const [ejercicios, setEjercicios] = useState([]);
  const [semana, setSemana] = useState(1);
  const [error, setError] = useState('');
  const [guardado, setGuardado] = useState(false);
  const [confirmar, dialogo] = useConfirmar();
  const [fecha, setFecha] = useState(() => fechaSugerida || new Date().toLocaleDateString('en-CA')); // AAAA-MM-DD

  useEffect(() => {
    Promise.all([api(`${base}/${id}`), api('/ejercicios')])
      .then(([p, e]) => { setPlan(p[clave]); setEjercicios(e.ejercicios); })
      .catch((e) => setError(e.message));
  }, [id, base, clave]);

  if (!plan) return error ? <p className="text-naranja text-sm">{error}</p> : null;

  /**
   * Modifica una copia del plan y marca que hay cambios sin guardar.
   * Cambia un dato y avisa que hay cambios sin guardar
   * @param {function(object): void} fn
   */
  const editar = (fn) => {
    setPlan((anterior) => {
      const copia = structuredClone(anterior);
      fn(copia);
      return copia;
    });
    setGuardado(false);
  };
  /** Días de la semana que se está viendo. */
  const diasDe = (p) => p.semanas.find((s) => s.semana === semana).dias;

  /** Funciones para agregar, quitar y cambiar días y bloques (i = día, j = bloque). */
  const agregarDia = () => editar((p) => { if (diasDe(p).length < 7) diasDe(p).push(diaVacio()); });
  /** Quita un día. */
  const quitarDia = (i) => editar((p) => diasDe(p).splice(i, 1));
  /** Cambia un campo de un día. */
  const cambiarDia = (i, campo, valor) => editar((p) => { diasDe(p)[i][campo] = valor; });
  /** Agrega un bloque a un día. */
  const agregarBloque = (i) => editar((p) => diasDe(p)[i].bloques.push(bloqueVacio(ejercicios[0]?.id)));
  /** Quita un bloque. */
  const quitarBloque = (i, j) => editar((p) => diasDe(p)[i].bloques.splice(j, 1));
  /** Cambia un campo de un bloque. */
  const cambiarBloque = (i, j, campo, valor) => editar((p) => { diasDe(p)[i].bloques[j][campo] = valor; });

  /**
   * Copia los días de la semana actual a otra(s). Reemplaza lo que hubiera ahí.
   * @param {number[]} destinos
   */
  async function copiarSemana(destinos) {
    const donde = destinos.length === 1 ? `la semana ${destinos[0]}` : 'las otras semanas';
    if (!await confirmar({ titulo: '¿Copiar esta semana?', texto: `Esto reemplaza el contenido de ${donde}.`, boton: 'Copiar y reemplazar' })) return;
    editar((p) => {
      const origen = structuredClone(diasDe(p));
      for (const s of p.semanas) if (destinos.includes(s.semana)) s.dias = structuredClone(origen);
    });
  }

  /** Guarda la plantilla o plan en la API. */
  async function guardar() {
    setError('');
    try {
      const respuesta = await api(`${base}/${id}`, {
        method: 'PUT',
        body: { nombre: plan.nombre, indicaciones: plan.indicaciones, semanas: plan.semanas },
      });
      setPlan(respuesta[clave]);
      setGuardado(true);
    } catch (e) {
      setError(e.message);
    }
  }

  /**
   * Acciones de un plan de alumno: asignar (activar), finalizar, descartar/cancelar
   * "confirmacion" = { titulo, texto, boton } para pedir confirmación dentro del sistema antes de actuar
   * @param {string} ruta - activar, finalizar o cancelar.
   * @param {object} body
   * @param {{titulo: string, texto: string, boton: string}} [confirmacion]
   */
  async function accionPlan(ruta, body, confirmacion) {
    if (confirmacion && !await confirmar({ ...confirmacion, peligro: true })) return;
    setError('');
    try {
      if (ruta === 'activar') {
        // antes de asignar, guarda los cambios pendientes (si falla, no se asigna)
        await api(`${base}/${id}`, { method: 'PUT', body: { nombre: plan.nombre, indicaciones: plan.indicaciones, semanas: plan.semanas } });
      }
      const r = await api(`${base}/${id}/${ruta}`, { method: 'POST', body });
      if (r.plan) setPlan(r.plan);
      else alVolver();
    } catch (e) {
      if (e.codigo === 'PLAN_SUPERPUESTO') return resolverChoque(e.datos, body.fechaInicio);
      setError(e.message);
    }
  }

  /**
   * El alumno ya tiene otro plan en esas fechas: ofrecemos las salidas, sin dejar al profe con un error suelto
   * @param {object} datos - choque, sugerenciaDespues y sugerenciaFinalizando.
   */
  async function resolverChoque({ choque, sugerenciaDespues, sugerenciaFinalizando }) {
    const enCurso = choque.situacion === 'en_curso';
    const opciones = [{ valor: 'despues', texto: `Empezar este plan el ${fmtFecha(sugerenciaDespues)}, cuando termine` }];
    opciones.push(enCurso
      ? { valor: 'finalizar', texto: `Finalizar "${choque.nombre}" hoy y empezar este el ${fmtFecha(sugerenciaFinalizando)}` }
      : { valor: 'cancelar', texto: `Cancelar "${choque.nombre}" (programado) y usar esas fechas` });
    const eleccion = await confirmar({
      titulo: 'El alumno ya tiene un plan en esas fechas',
      texto: `"${choque.nombre}" va del ${fmtFecha(choque.fechaInicio)} al ${fmtFecha(choque.fechaFin)}${enCurso ? ' y está en curso' : ''}. Un alumno no puede tener dos planes a la vez. ¿Qué querés hacer?`,
      opciones, cancelar: 'No asignar todavía',
    });
    if (!eleccion) return;
    try {
      let nuevaFecha = fecha;
      if (eleccion === 'despues') nuevaFecha = sugerenciaDespues;
      if (eleccion === 'finalizar') { await api(`/planes/${choque.id}/finalizar`, { method: 'POST', body: {} }); nuevaFecha = sugerenciaFinalizando; }
      if (eleccion === 'cancelar') { await api(`/planes/${choque.id}/cancelar`, { method: 'POST', body: {} }); }
      setFecha(nuevaFecha);
      const r = await api(`${base}/${id}/activar`, { method: 'POST', body: { fechaInicio: nuevaFecha } });
      if (r.plan) setPlan(r.plan); else alVolver();
    } catch (e) {
      setError(e.message);
    }
  }

  const dias = diasDe(plan);
  const otras = [1, 2, 3, 4].filter((n) => n !== semana);

  return (
    <div className="space-y-4 text-left">
      {dialogo}
      <button onClick={alVolver} className="text-sm text-gris underline">← Volver a las plantillas</button>
      {plan.alumno && (
        <p className="text-sm">
          Plan para <b>{plan.alumno.nombre}</b> ·{' '}
          <span className="rounded-full bg-durazno px-2 py-0.5 text-xs">{ETIQUETAS[plan.situacion] || plan.situacion}</span>
          {plan.fechaInicio && <span className="text-gris"> · {plan.fechaInicio} al {plan.fechaFin}</span>}
        </p>
      )}
      {!plan.puedeEditar && <p className="text-sm text-gris">{plan.alumno ? 'Este plan ya terminó: solo se puede mirar.' : 'Solo podés mirarla: la creó otra persona.'}</p>}

      <fieldset disabled={!plan.puedeEditar} className="space-y-4">
        <input className={estiloInput} value={plan.nombre} onChange={(e) => editar((p) => { p.nombre = e.target.value; })} placeholder="Nombre de la plantilla" />

        <div className="flex gap-1 p-1 rounded-full bg-lav-suave">
          {[1, 2, 3, 4].map((n) => (
            <button type="button" key={n} onClick={() => setSemana(n)}
              className={`flex-1 rounded-full py-1.5 text-sm font-medium ${semana === n ? 'bg-violeta text-crema' : 'text-gris'}`}>
              Semana {n}
            </button>
          ))}
        </div>

        {dias.length === 0 && <p className="text-sm text-gris">Esta semana todavía no tiene días.</p>}

        {dias.map((d, i) => (
          <div key={i} className="rounded-2xl border border-lavanda bg-lav-clara p-3 space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <b className="text-violeta">Día {i + 1}</b>
              <input className={`${chico} flex-1 min-w-32`} placeholder="Título (opcional): Series, Fondo largo…" value={d.titulo} onChange={(e) => cambiarDia(i, 'titulo', e.target.value)} />
              <label className="text-xs text-gris flex items-center gap-1">
                <input type="checkbox" checked={d.esDescanso} onChange={(e) => cambiarDia(i, 'esDescanso', e.target.checked)} /> Descanso
              </label>
              <button type="button" onClick={() => quitarDia(i)} className="text-xs text-naranja underline">Quitar día</button>
            </div>

            {!d.esDescanso && d.bloques.map((b, j) => (
              <div key={j} className="rounded-xl bg-white border border-lavanda p-2 space-y-1.5">
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                  <select className={`${chico} col-span-2`} value={b.ejercicioId ?? ''} onChange={(e) => cambiarBloque(i, j, 'ejercicioId', Number(e.target.value))}>
                    {!ejercicios.some((x) => x.id === b.ejercicioId) && <option value={b.ejercicioId}>{b.ejercicioNombre}</option>}
                    {ejercicios.map((x) => <option key={x.id} value={x.id}>{x.nombre}</option>)}
                  </select>
                  <input className={chico} type="number" min="1" placeholder="Series" value={b.series ?? ''} onChange={(e) => cambiarBloque(i, j, 'series', e.target.value)} />
                  <input className={chico} type="number" min="0" step="any" placeholder="Cantidad" value={b.cantidad ?? ''} onChange={(e) => cambiarBloque(i, j, 'cantidad', e.target.value)} />
                  <select className={chico} value={b.unidad ?? ''} onChange={(e) => cambiarBloque(i, j, 'unidad', e.target.value)}>
                    <option value="min">min</option><option value="km">km</option><option value="m">m</option>
                  </select>
                </div>
                <div className="grid sm:grid-cols-4 gap-1.5">
                  <input className={chico} type="number" min="0" placeholder="Pausa (seg)" value={b.descansoSeg ?? ''} onChange={(e) => cambiarBloque(i, j, 'descansoSeg', e.target.value)} />
                  <input className={`${chico} sm:col-span-2`} placeholder="Intensidad: ritmo, zona o sensación" value={b.intensidad} onChange={(e) => cambiarBloque(i, j, 'intensidad', e.target.value)} />
                  <button type="button" onClick={() => quitarBloque(i, j)} className="text-xs text-naranja underline">Quitar</button>
                </div>
                <input className={chico} placeholder="Indicaciones (opcional)" value={b.indicaciones} onChange={(e) => cambiarBloque(i, j, 'indicaciones', e.target.value)} />
              </div>
            ))}
            {!d.esDescanso && (
              <button type="button" onClick={() => agregarBloque(i)} className="text-sm text-violeta font-medium">+ Ejercicio</button>
            )}
          </div>
        ))}

        <div className="flex flex-wrap items-center gap-2">
          {dias.length < 7 && <button type="button" onClick={agregarDia} className="rounded-full border border-tinta px-4 py-1.5 text-sm">+ Día</button>}
          {dias.length > 0 && (
            <span className="text-xs text-gris flex items-center gap-1 flex-wrap">
              Copiar esta semana a:
              {otras.map((n) => <button type="button" key={n} onClick={() => copiarSemana([n])} className="rounded-full border border-lavanda px-2 py-0.5">Sem. {n}</button>)}
              <button type="button" onClick={() => copiarSemana(otras)} className="rounded-full border border-lavanda px-2 py-0.5">Todas</button>
            </span>
          )}
        </div>

        <textarea className={estiloTextarea} rows={2} placeholder="Indicaciones generales del plan (opcional)" value={plan.indicaciones} onChange={(e) => editar((p) => { p.indicaciones = e.target.value; })} />
      </fieldset>

      {error && <p className="text-naranja text-sm">{error}</p>}
      {plan.puedeEditar && (
        <div className="flex items-center gap-3">
          <button onClick={guardar} className={`${estiloBoton} sm:w-auto sm:px-8`}>Guardar plantilla</button>
          {guardado && <span className="text-sm text-verde font-medium">Guardado ✓</span>}
        </div>
      )}
      {plan.alumno && plan.estado === 'borrador' && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-lavanda p-3">
          <label className="text-sm text-gris">Empieza el <input type="date" value={fecha} onChange={(e) => setFecha(e.target.value)} className={chico + ' !w-auto'} /></label>
          <button onClick={() => accionPlan('activar', { fechaInicio: fecha })} className="rounded-full bg-verde border border-tinta px-4 py-1.5 text-sm font-medium">Asignar plan</button>
          <button onClick={() => accionPlan('cancelar', {}, { titulo: '¿Descartar este borrador?', texto: 'Se pierde este borrador del plan. La plantilla original no se toca.', boton: 'Descartar' })} className="rounded-full border border-naranja text-naranja px-4 py-1.5 text-sm">Descartar borrador</button>
        </div>
      )}
      {plan.alumno && plan.situacion === 'en_curso' && (
        <div className="flex flex-wrap gap-2 rounded-2xl border border-lavanda p-3">
          <button onClick={() => accionPlan('finalizar', {}, { titulo: '¿Finalizar el plan?', texto: 'Se da por terminado hoy y las fechas que quedaban se liberan.', boton: 'Finalizar plan' })} className="rounded-full bg-verde border border-tinta px-4 py-1.5 text-sm font-medium">Finalizar plan</button>
        </div>
      )}
      {plan.alumno && plan.situacion === 'programado' && (
        <div className="flex flex-wrap gap-2 rounded-2xl border border-lavanda p-3">
          <button onClick={() => accionPlan('cancelar', {}, { titulo: '¿Cancelar este plan programado?', texto: 'El alumno ya no lo va a ver.', boton: 'Cancelar plan' })} className="rounded-full border border-naranja text-naranja px-4 py-1.5 text-sm">Cancelar plan programado</button>
        </div>
      )}
    </div>
  );
}
