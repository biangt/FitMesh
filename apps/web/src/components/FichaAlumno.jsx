/** @fileoverview Ficha completa de un alumno, vista por su profe. */

import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { fechaCorta } from '../utils/formato.js';
import { filtrar } from '../utils/buscar.js';
import BarraProgreso from './BarraProgreso.jsx';
import Buscador, { SinResultados } from './Buscador.jsx';
import GraficoPeso from './GraficoPeso.jsx';
import SesionesPorMes from './SesionesPorMes.jsx';

/** Nombres de los meses. */
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
/** Convierte una fecha en "mes año". */
const desdeTexto = (f) => (f ? `${MESES[Number(f.split('-')[1]) - 1]} ${f.split('-')[0]}` : '');

/**
 * Ficha de un alumno (solo la ve su profe asignado): datos, salud, plan y sesiones con comentarios.
 * @param {object} props
 * @param {{id: number}} props.alumno
 * @param {function(): void} props.alVolver
 * @param {function(): void} props.alAbrirPlanes
 * @returns {?JSX.Element}
 */
export default function FichaAlumno({ alumno, alVolver, alAbrirPlanes }) {
  const [f, setF] = useState(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');

  /** Pide la ficha a la API. */
  const cargar = useCallback(async () => {
    try {
      setF(await api(`/alumnos/${alumno.id}/ficha`));
    } catch (e) {
      setError(e.message);
    }
  }, [alumno.id]);
  useEffect(() => { cargar(); }, [cargar]);

  /** Alterna la cuota entre al día y vencida. */
  async function cambiarCuota() {
    setError('');
    try {
      await api(`/alumnos/${alumno.id}/cuota`, { method: 'POST', body: { estado: f.alumno.cuotaEstado === 'al_dia' ? 'vencida' : 'al_dia' } });
      await cargar();
    } catch (e) {
      setError(e.message);
    }
  }

  if (!f) return error ? <p className="text-naranja text-sm">{error}</p> : null;
  const a = f.alumno;
  const sesiones = filtrar(f.sesiones, q, (s) => [s.titulo, s.plan, s.comentario, s.estado === 'hecha' ? 'hecha' : 'omitida', fechaCorta(s.fecha)]);
  /** Dibuja un recuadro con título, valor y dato extra. */
  const dato = (titulo, valor, extra) => (
    <div className="rounded-2xl border border-lavanda bg-lav-clara p-3">
      <p className="text-xs text-gris">{titulo}</p>
      <p className="font-semibold">{valor}</p>
      {extra && <p className="text-xs text-gris">{extra}</p>}
    </div>
  );

  return (
    <div className="space-y-4 text-left">
      <button onClick={alVolver} className="text-sm text-gris underline">← Volver a mis alumnos</button>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-violeta">{a.nombre}</h2>
          <p className="text-sm text-gris">
            Alumno desde {desdeTexto(a.desde)} · {f.plan ? `Plan: ${f.plan.nombre}${f.plan.situacion === 'en_curso' ? ` (semana ${f.plan.semana}/4)` : ' (programado)'}` : 'Sin plan'}
          </p>
          <p className="text-xs text-gris">{a.email}</p>
          {f.plan?.progreso && <div className="mt-2 w-64 max-w-full"><BarraProgreso progreso={f.plan.progreso} /></div>}
        </div>
        <button onClick={alAbrirPlanes} className="rounded-full bg-lavanda border border-tinta px-4 py-1.5 text-sm font-medium">Planes del alumno</button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {dato('Peso', f.ultimoPeso ? `${String(f.ultimoPeso.kg).replace('.', ',')} kg` : '—', f.ultimoPeso && `Registrado el ${fechaCorta(f.ultimoPeso.fecha)}`)}
        {dato('Edad', a.edad !== null && a.edad !== undefined ? `${a.edad} años` : '—', a.fechaNac && `Nació el ${fechaCorta(a.fechaNac)}`)}
        {dato('Altura', a.alturaCm ? `${a.alturaCm} cm` : '—')}
        {dato('Alimentación', a.alimentacion || '—')}
        {dato('Cuota', a.cuotaEstado === 'al_dia' ? 'Al día' : 'Vencida')}
      </div>
      <button onClick={cambiarCuota} className="rounded-full border border-tinta px-4 py-1.5 text-sm">
        Marcar cuota como {a.cuotaEstado === 'al_dia' ? 'vencida' : 'al día'}
      </button>
      {error && <p className="text-naranja text-sm">{error}</p>}

      <section className="space-y-1">
        <h3 className="text-sm font-semibold text-violeta">Patologías / condiciones</h3>
        <p className="rounded-2xl border border-lavanda p-3 text-sm">
          {a.patologias || <span className="text-gris">El alumno no cargó ninguna.</span>}
        </p>
      </section>

      <section className="space-y-1">
        <h3 className="text-sm font-semibold text-violeta">Comentario de salud</h3>
        <p className="rounded-2xl border border-lavanda p-3 text-sm">
          {f.comentarioSalud ? <>{f.comentarioSalud.texto} <span className="text-xs text-gris">({fechaCorta(f.comentarioSalud.fecha)})</span></> : <span className="text-gris">El alumno no cargó ninguno.</span>}
        </p>
        <p className="text-xs text-gris">Esta información la ven solo el alumno y vos.</p>
      </section>

      {f.pesosMensuales.length > 0 && (
        <section className="space-y-1">
          <h3 className="text-sm font-semibold text-violeta">Evolución del peso (promedio mensual)</h3>
          <div className="rounded-2xl border border-lavanda p-2">
            <GraficoPeso datos={f.pesosMensuales.slice(-12)} />
          </div>
          {f.pesosMensuales.length === 1 && <p className="text-xs text-gris">Con un solo mes cargado se ve un punto; la línea aparece desde el segundo mes.</p>}
        </section>
      )}

      <section className="space-y-2">
        <h3 className="text-sm font-semibold text-violeta">Historial de sesiones</h3>
        {f.sesiones.length === 0 && <p className="text-sm text-gris">Todavía no tiene sesiones.</p>}
        {f.sesiones.length > 0 && <Buscador valor={q} alCambiar={setQ} placeholder="Buscar en sus sesiones y comentarios" />}
        {f.sesiones.length > 0 && sesiones.length === 0 && <SinResultados consulta={q} />}
        {sesiones.length > 0 && <SesionesPorMes sesiones={sesiones} abrirTodo={!!q.trim()} />}
      </section>
    </div>
  );
}
