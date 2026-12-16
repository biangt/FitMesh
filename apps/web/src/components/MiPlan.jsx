/** @fileoverview Plan vigente del alumno y marcado de sesiones. */

import { useEffect, useState } from 'react';
import { api } from '../services/api.js';
import BarraProgreso from './BarraProgreso.jsx';
import { fechaCorta, medidaDeBloque } from '../utils/formato.js';

/** Texto y color de cada estado de sesión. */
const ESTADOS = {
  pendiente: ['Pendiente', 'bg-lav-suave text-gris'],
  hecha: ['Hecha', 'bg-verde text-tinta'],
  omitida: ['Omitida', 'bg-durazno text-tinta'],
};

/**
 * Pestaña "Mi plan" del alumno: semanas, días, detalle de la sesión y cómo marcarla.
 * @returns {?JSX.Element}
 */
export default function MiPlan() {
  const [datos, setDatos] = useState(undefined); // undefined = cargando, { plan } después
  const [semana, setSemana] = useState(1);
  const [vista, setVista] = useState(null); // null = lista | { sesion } = detalle | { sesion, fin } = resultado
  const [error, setError] = useState('');

  /**
   * primera = true solo al abrir la pantalla: ahí se salta a la semana actual
   * @param {boolean} [primera=false]
   */
  async function cargar(primera = false) {
    const d = await api('/mi/plan');
    setDatos(d);
    if (primera && d.plan) setSemana(d.plan.semanaActual);
  }
  useEffect(() => { cargar(true).catch((e) => setError(e.message)); }, []);

  if (datos === undefined) return error ? <p className="text-naranja text-sm">{error}</p> : null;
  if (!datos.plan) {
    return <p className="text-sm text-gris text-center py-6">Todavía no tenés un plan asignado. Tu profe te va a avisar cuando esté listo.</p>;
  }

  const plan = datos.plan;
  const todos = plan.semanas.flatMap((s) => s.dias.map((d) => ({ ...d, semana: s.semana })));
  const siguiente = todos.find((d) => !d.esDescanso && d.estado === 'pendiente');
  /** Busca un día del plan por id. */
  const buscar = (id) => todos.find((d) => d.id === id);

  if (vista?.fin) {
    const s = buscar(vista.sesion);
    const prox = todos.find((d) => !d.esDescanso && d.estado === 'pendiente');
    return (
      <div className="text-center space-y-3 py-4">
        <h2 className="text-xl font-bold text-violeta">{vista.fin === 'hecha' ? '¡Sesión completada!' : 'Sesión omitida'}</h2>
        <p className="text-sm text-gris">Día {s.dia}{s.titulo && ` · ${s.titulo}`}</p>
        {s.comentario && <p className="text-sm italic">“{s.comentario}”</p>}
        <p className="text-xs text-gris">{plan.profesor ? `${plan.profesor} lo ve en su seguimiento.` : 'Tu profe lo ve en su seguimiento.'}</p>
        {prox && <p className="text-sm">Próxima sesión: <b>Semana {prox.semana} · Día {prox.dia}{prox.titulo && ` · ${prox.titulo}`}</b></p>}
        <button onClick={() => setVista(null)} className="rounded-full bg-violeta text-crema px-6 py-2 text-sm">Volver a mi plan</button>
      </div>
    );
  }

  if (vista?.sesion) {
    return (
      <Detalle
        sesion={buscar(vista.sesion)} plan={plan}
        alVolver={() => setVista(null)}
        alGuardar={async (estado, comentario) => {
          await api(`/mi/sesiones/${vista.sesion}`, { method: 'POST', body: { estado, comentario } });
          await cargar();
          setVista({ sesion: vista.sesion, fin: estado });
        }}
      />
    );
  }

  const dias = plan.semanas.find((s) => s.semana === semana).dias;
  return (
    <div className="space-y-3 text-left">
      <div>
        <h2 className="font-semibold text-violeta">{plan.nombre}</h2>
        <p className="text-xs text-gris">
          {plan.situacion === 'programado'
            ? `Empieza el ${fechaCorta(plan.fechaInicio)}`
            : `${plan.profesor ? `Profe ${plan.profesor} · ` : ''}Semana ${plan.semanaActual} de 4`}
        </p>
        {plan.situacion === 'en_curso' && <div className="mt-2"><BarraProgreso progreso={plan.progreso} /></div>}
      </div>
      <div className="flex gap-1 p-1 rounded-full bg-lav-suave">
        {[1, 2, 3, 4].map((n) => (
          <button key={n} onClick={() => setSemana(n)}
            className={`flex-1 rounded-full py-1.5 text-xs font-medium ${semana === n ? 'bg-violeta text-crema' : 'text-gris'}`}>
            Sem. {n}
          </button>
        ))}
      </div>
      {dias.length === 0 && <p className="text-sm text-gris">Esta semana no tiene días cargados.</p>}
      {dias.map((d) => {
        const [txt, clase] = d.esDescanso ? ['Descanso', 'bg-lav-clara text-gris'] : ESTADOS[d.estado];
        const esSiguiente = siguiente?.id === d.id && plan.situacion === 'en_curso';
        return (
          <button key={d.id} disabled={d.esDescanso || plan.situacion !== 'en_curso'} onClick={() => setVista({ sesion: d.id })}
            className={`w-full text-left rounded-2xl border p-3 flex items-start justify-between gap-2 bg-white ${esSiguiente ? 'border-naranja' : 'border-lavanda'} disabled:opacity-80`}>
            <span className="text-sm">
              <b>Día {d.dia}</b>{d.titulo && <> · {d.titulo}</>}
              {esSiguiente && <span className="ml-2 text-xs text-naranja font-medium">Siguiente</span>}
              <br />
              <span className="text-gris text-xs">{d.esDescanso ? 'Día libre' : d.bloques.map((b) => b.ejercicio).join(' · ') || 'Sin ejercicios'}</span>
            </span>
            <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs ${clase}`}>{txt}</span>
          </button>
        );
      })}
      {plan.indicaciones && (
        <div className="rounded-2xl bg-lav-clara p-3 text-sm"><b>Indicaciones de tu profe</b><br />{plan.indicaciones}</div>
      )}
    </div>
  );
}

/**
 * Detalle de una sesión y formulario para marcarla.
 * @param {object} props
 * @param {object} props.sesion
 * @param {object} props.plan
 * @param {function(): void} props.alVolver
 * @param {function(string, string): Promise<void>} props.alGuardar - Recibe estado y comentario.
 * @returns {JSX.Element}
 */
function Detalle({ sesion, plan, alVolver, alGuardar }) {
  const [marcando, setMarcando] = useState(false);
  const [estado, setEstado] = useState(sesion.estado === 'omitida' ? 'omitida' : 'hecha');
  const [comentario, setComentario] = useState(sesion.comentario);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  /** @param {React.FormEvent} e */
  async function enviar(e) {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      await alGuardar(estado, comentario);
    } catch (err) {
      setError(err.message);
      setEnviando(false);
    }
  }

  return (
    <div className="space-y-3 text-left">
      <button onClick={alVolver} className="text-sm text-gris underline">← Volver a mi plan</button>
      <h2 className="font-semibold text-violeta">Día {sesion.dia}{sesion.titulo && ` · ${sesion.titulo}`}</h2>
      <p className="text-xs text-gris">Semana {sesion.semana}</p>

      {sesion.bloques.map((b, i) => (
        <div key={i} className="rounded-2xl border border-lavanda bg-white p-3 text-sm">
          <b>{b.ejercicio}</b>
          {medidaDeBloque(b) && <div className="text-gris">{medidaDeBloque(b)}</div>}
          {b.indicaciones && <div className="text-xs mt-1">{b.indicaciones}</div>}
        </div>
      ))}
      {plan.indicaciones && <div className="rounded-2xl bg-lav-clara p-3 text-sm"><b>Indicaciones de tu profe</b><br />{plan.indicaciones}</div>}

      {sesion.estado !== 'pendiente' && !marcando && (
        <p className="text-sm">Ya la marcaste como <b>{sesion.estado === 'hecha' ? 'hecha' : 'omitida'}</b>.{sesion.comentario && <> “{sesion.comentario}”</>}</p>
      )}

      {!marcando ? (
        <button onClick={() => setMarcando(true)} className="w-full rounded-full bg-naranja text-white font-semibold py-2.5">
          {sesion.estado === 'pendiente' ? 'Finalizar entrenamiento' : 'Cambiar mi respuesta'}
        </button>
      ) : (
        <form onSubmit={enviar} className="space-y-3 rounded-2xl border border-lavanda p-3">
          <p className="text-sm font-medium">{estado === 'hecha' ? '¿Cómo te fue?' : '¿Qué pasó?'}</p>
          <div className="flex gap-2">
            {[['hecha', 'La hice'], ['omitida', 'No pude']].map(([v, t]) => (
              <button type="button" key={v} onClick={() => setEstado(v)}
                className={`flex-1 rounded-full py-2 text-sm border ${estado === v ? 'bg-violeta text-crema border-violeta' : 'border-lavanda text-gris'}`}>{t}</button>
            ))}
          </div>
          <textarea rows={3} maxLength={500} value={comentario} onChange={(e) => setComentario(e.target.value)}
            placeholder={estado === 'hecha' ? 'Comentario para tu profe (opcional)' : 'Contale a tu profe (opcional)'}
            className="w-full rounded-2xl border border-lavanda bg-lav-clara px-4 py-2.5 outline-none focus:border-violeta text-sm" />
          {error && <p className="text-naranja text-sm">{error}</p>}
          <div className="flex gap-2">
            <button disabled={enviando} className="flex-1 rounded-full bg-naranja text-white font-semibold py-2.5 disabled:opacity-60">
              {estado === 'hecha' ? 'Guardar y completar' : 'Marcar como omitida'}
            </button>
            <button type="button" onClick={() => setMarcando(false)} className="rounded-full border border-tinta px-4 text-sm">Cerrar sin guardar</button>
          </div>
        </form>
      )}
    </div>
  );
}
