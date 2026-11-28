import { useCallback, useEffect, useState } from 'react';
import { api } from '../services/api.js';

// Lista de alumnos. vista="mios" (los del profesor) o "sin-asignar" (panel general).
export default function Alumnos({ vista }) {
  const [lista, setLista] = useState(null);
  const [error, setError] = useState('');

  const cargar = useCallback(async () => {
    try {
      setLista((await api(`/alumnos?vista=${vista}`)).alumnos);
    } catch (e) {
      setError(e.message);
    }
  }, [vista]);

  useEffect(() => { setLista(null); cargar(); }, [cargar]);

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

  if (!lista) return error ? <p className="text-naranja text-sm">{error}</p> : null;
  const btn = 'rounded-full px-3 py-1 text-xs font-medium border border-tinta';

  return (
    <div className="space-y-2">
      {error && <p className="text-naranja text-sm">{error}</p>}
      {lista.length === 0 && (
        <p className="text-gris text-sm">
          {vista === 'mios' ? 'Todavía no tenés alumnos. Asignate alguno desde "Sin asignar".' : 'No hay alumnos sin asignar.'}
        </p>
      )}
      {lista.map((a) => (
        <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-lavanda bg-lav-clara p-3">
          <div className="text-sm">
            <b>{a.nombre}</b><br /><span className="text-gris">{a.email}</span>
          </div>
          <div className="flex items-center gap-2">
            {vista === 'mios' ? (
              <>
                <button
                  onClick={() => accion(a.id, 'cuota', { estado: a.cuotaEstado === 'al_dia' ? 'vencida' : 'al_dia' })}
                  className={`${btn} ${a.cuotaEstado === 'al_dia' ? 'bg-verde' : 'bg-durazno'}`}
                  title="Tocá para cambiar"
                >
                  Cuota: {a.cuotaEstado === 'al_dia' ? 'al día' : 'vencida'}
                </button>
                <button onClick={() => accion(a.id, 'soltar')} className={btn}>Soltar</button>
              </>
            ) : (
              <button onClick={() => accion(a.id, 'asignarme')} className={`${btn} bg-verde`}>Asignármelo</button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
