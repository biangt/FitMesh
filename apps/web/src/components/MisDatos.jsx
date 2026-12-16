/** @fileoverview Perfil y registro de peso y salud del alumno. */

import { useEffect, useState } from 'react';
import { api } from '../services/api.js';
import { estiloBoton, estiloTextarea } from './AuthLayout.jsx';
import { fechaCorta } from '../utils/formato.js';

/** Opciones de alimentación y estilo de los campos. */
const OPCIONES = ['Vegetariano', 'Vegano', 'Celíaco', 'Sin lactosa'];
const campo = 'w-full rounded-full border border-lavanda bg-lav-clara px-4 py-2.5 outline-none focus:border-violeta';

/**
 * "Celíaco, Vegetariano, Sin frutos secos" -> { marcadas: ['Celíaco','Vegetariano'], otra: 'Sin frutos secos' }
 * @param {string} texto
 * @returns {{marcadas: string[], otra: string}}
 */
function separar(texto) {
  const partes = (texto || '').split(',').map((x) => x.trim()).filter(Boolean);
  return { marcadas: partes.filter((x) => OPCIONES.includes(x)), otra: partes.filter((x) => !OPCIONES.includes(x)).join(', ') };
}

/**
 * Pestaña "Mis datos". Solo los ven el alumno y su profe asignado.
 * @returns {JSX.Element}
 */
export default function MisDatos() {
  return (
    <div className="space-y-6 text-left">
      <p className="text-sm text-gris">Esta información la ven solo vos y tu profe.</p>
      <Perfil />
      <Registro />
    </div>
  );
}

/**
 * Datos que casi no cambian. La edad se calcula sola con la fecha de nacimiento.
 * @returns {?JSX.Element}
 */
function Perfil() {
  const [p, setP] = useState(null);
  const [marcadas, setMarcadas] = useState([]);
  const [otra, setOtra] = useState('');
  const [error, setError] = useState('');
  const [editando, setEditando] = useState(false);
  const [original, setOriginal] = useState({});

  /**
   * Vuelca el perfil recibido en el estado del formulario.
   * @param {object} perfil
   */
  function cargar(perfil) {
    setP(perfil);
    setOriginal(perfil);
    const s = separar(perfil.alimentacion);
    setMarcadas(s.marcadas);
    setOtra(s.otra);
  }
  /** Descarta los cambios y vuelve al modo lectura. */
  const cancelar = () => { cargar(original); setError(''); setEditando(false); };
  /** Indica si el perfil tiene algún dato cargado. */
  const tieneDatos = (x) => !!(x.fechaNac || x.alturaCm || x.alimentacion || x.patologias);
  useEffect(() => {
    api('/mi/perfil').then((d) => { cargar(d.perfil); setEditando(!tieneDatos(d.perfil)); }).catch((e) => setError(e.message));
  }, []);

  if (!p) return error ? <p className="text-naranja text-sm">{error}</p> : null;
  /** Devuelve el onChange de un campo del perfil. */
  const cambiar = (k) => (e) => setP({ ...p, [k]: e.target.value });
  /** Marca o desmarca una opción de alimentación. */
  const alternar = (o) => setMarcadas(marcadas.includes(o) ? marcadas.filter((x) => x !== o) : [...marcadas, o]);

  // Modo lectura: lo guardado se ve fijo y un botón permite volver a editarlo.
  if (!editando) {
    const fila = (titulo, valor) => (
      <div className="rounded-2xl border border-lavanda p-3">
        <p className="text-xs text-gris">{titulo}</p>
        <p className="text-sm font-medium">{valor || <span className="text-gris font-normal">—</span>}</p>
      </div>
    );
    return (
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-semibold text-violeta">Mi perfil</h3>
          <span className="text-xs text-verde font-medium">Guardado ✓</span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {fila('Edad', p.edad !== null ? `${p.edad} años` : '')}
          {fila('Altura', p.alturaCm ? `${p.alturaCm} cm` : '')}
        </div>
        {fila('Alimentación', p.alimentacion)}
        {fila('Patologías o condiciones de salud', p.patologias)}
        <button type="button" onClick={() => { setError(''); setEditando(true); }}
          className="w-full rounded-full border border-tinta px-5 py-2 text-sm font-medium">Editar mis datos</button>
      </section>
    );
  }

  /**
   * Guarda el perfil en la API.
   * @param {React.FormEvent} e
   */
  async function guardar(e) {
    e.preventDefault();
    setError('');
    try {
      const alimentacion = [...marcadas, ...(otra.trim() ? [otra.trim()] : [])].join(', ');
      const d = await api('/mi/perfil', { method: 'PUT', body: { fechaNac: p.fechaNac, alturaCm: p.alturaCm, alimentacion, patologias: p.patologias } });
      cargar(d.perfil);
      setEditando(false);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <form onSubmit={guardar} className="space-y-3">
      <h3 className="text-sm font-semibold text-violeta">Mi perfil</h3>
      <div className="grid grid-cols-2 gap-2">
        <label className="text-xs text-gris space-y-1 block">Fecha de nacimiento
          <input type="date" className={campo} value={p.fechaNac} onChange={cambiar('fechaNac')} />
        </label>
        <label className="text-xs text-gris space-y-1 block">Altura (cm)
          <input className={campo} inputMode="numeric" placeholder="Ej: 170" value={p.alturaCm ?? ''} onChange={cambiar('alturaCm')} />
        </label>
      </div>
      {p.edad !== null && <p className="text-sm text-violeta font-medium">Edad: {p.edad} años</p>}
      <div className="space-y-1">
        <p className="text-xs text-gris">Alimentación</p>
        <div className="flex flex-wrap gap-2">
          {OPCIONES.map((o) => (
            <button type="button" key={o} onClick={() => alternar(o)} aria-pressed={marcadas.includes(o)}
              className={`rounded-full border px-3 py-1 text-sm ${marcadas.includes(o) ? 'bg-violeta text-crema border-violeta' : 'border-lavanda bg-white'}`}>{o}</button>
          ))}
        </div>
        <input className={campo} maxLength={100} placeholder="Otra (ej: alergia a frutos secos)" value={otra} onChange={(e) => setOtra(e.target.value)} />
      </div>
      <label className="text-xs text-gris space-y-1 block">Patologías o condiciones de salud
        <textarea rows={2} maxLength={500} className={estiloTextarea} placeholder="Ej: asma, operación de rodilla" value={p.patologias} onChange={cambiar('patologias')} />
      </label>
      {error && <p className="text-naranja text-sm">{error}</p>}
      <button className={estiloBoton}>Guardar perfil</button>
      {tieneDatos(original) && (
        <button type="button" onClick={cancelar} className="w-full rounded-full border border-tinta px-5 py-2 text-sm">Cancelar</button>
      )}
    </form>
  );
}

/**
 * Formulario del registro diario (peso y salud) y lista de los anteriores.
 * Registro de hoy: se van acumulando para ver la evolución.
 * @returns {JSX.Element}
 */
function Registro() {
  const [lista, setLista] = useState(null);
  const [peso, setPeso] = useState('');
  const [comentario, setComentario] = useState('');
  const [error, setError] = useState('');
  const [ok, setOk] = useState(false);

  useEffect(() => { api('/mi/medidas').then((d) => setLista(d.registros)).catch((e) => setError(e.message)); }, []);

  /**
   * Guarda el registro de peso y salud.
   * @param {React.FormEvent} e
   */
  async function guardar(e) {
    e.preventDefault();
    setError('');
    setOk(false);
    try {
      const d = await api('/mi/medidas', { method: 'POST', body: { pesoKg: peso, comentarioSalud: comentario } });
      setLista(d.registros);
      setPeso('');
      setComentario('');
      setOk(true);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="space-y-3">
      <form onSubmit={guardar} className="space-y-2">
        <h3 className="text-sm font-semibold text-violeta">Registro de hoy</h3>
        <input className={campo} inputMode="decimal" placeholder="Peso (kg)" value={peso} onChange={(e) => setPeso(e.target.value)} />
        <textarea rows={2} maxLength={500} className={estiloTextarea} placeholder="Comentario de salud. Ej: me molesta la rodilla derecha" value={comentario} onChange={(e) => setComentario(e.target.value)} />
        {error && <p className="text-naranja text-sm">{error}</p>}
        <button className={estiloBoton}>Guardar registro</button>
        {ok && <p className="text-sm text-verde font-medium text-center">Guardado ✓</p>}
      </form>
      {lista && lista.length > 0 && (
        <section className="space-y-2">
          <h3 className="text-sm font-semibold text-violeta">Registros anteriores</h3>
          {lista.map((m) => (
            <div key={m.id} className="rounded-2xl border border-lavanda bg-white p-3 text-sm">
              <b>{fechaCorta(m.fecha)}</b>{m.pesoKg && <> · {String(m.pesoKg).replace('.', ',')} kg</>}
              {m.comentarioSalud && <p className="text-gris">{m.comentarioSalud}</p>}
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
