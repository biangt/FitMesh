/** @fileoverview Registro de mails enviados, para el superadmin. */

import { useEffect, useState } from 'react';
import Buscador, { SinResultados } from './Buscador.jsx';
import { api } from '../services/api.js';
import { filtrar } from '../utils/buscar.js';
import { fechaCorta } from '../utils/formato.js';

/** Nombre visible de cada tipo de mail y de cada estado. */
const TIPOS = {
  solicitud_nueva: 'Nueva solicitud', solicitud_aprobada: 'Solicitud aprobada', solicitud_rechazada: 'Solicitud rechazada',
  agrupacion_creada: 'Agrupación creada', agrupacion_suspendida: 'Agrupación suspendida', agrupacion_reactivada: 'Agrupación reactivada',
  agrupacion_renovada: 'Agrupación renovada', plan_activado: 'Plan asignado', plan_cancelado: 'Plan cancelado',
  plan_finalizado: 'Plan finalizado', cuenta_creada: 'Cuenta creada', vencimiento_proximo: 'Vencimiento próximo', agrupacion_en_gracia: 'Agrupación en gracia', agrupacion_suspendida_vencimiento: 'Suspendida por vencimiento', plan_por_terminar: 'Plan por terminar', plan_por_terminar_profe: 'Plan por terminar (profe)', cupo_alcanzado: 'Cupo alcanzado', recuperar_contrasena: 'Recuperar contraseña', contrasena_cambiada: 'Contraseña cambiada', alumno_asignado: 'Alumno asignado', alumno_desvinculado: 'Alumno desvinculado', cuota_vencida: 'Cuota vencida',
};
const ESTADOS = {
  enviado: ['Enviado', 'bg-verde'],
  simulado: ['Simulado', 'bg-lavanda'],
  error: ['Error', 'bg-naranja text-white'],
};

/**
 * Registro de todos los mails que generó la app (solo lectura, para el superadmin).
 * @returns {JSX.Element}
 */
export default function RegistroMails() {
  const [mails, setMails] = useState(null);
  const [error, setError] = useState('');
  const [q, setQ] = useState('');
  const [abierto, setAbierto] = useState(null);
  const [aviso, setAviso] = useState('');

  /** Pide el registro de mails. */
  const cargar = () => api('/mails').then((r) => setMails(r.mails)).catch((e) => setError(e.message));
  useEffect(() => { cargar(); }, []);

  /** Corre ya la revisión de avisos automáticos (la API también la hace sola cada pocas horas) */
  async function revisarAvisos() {
    setError(''); setAviso('');
    try {
      const { enviados } = await api('/mails/avisos', { method: 'POST' });
      const total = Object.values(enviados).reduce((n, x) => n + x, 0);
      setAviso(total ? `Se generaron ${total} aviso${total > 1 ? 's' : ''} nuevo${total > 1 ? 's' : ''}.` : 'No hay avisos nuevos para enviar.');
      await cargar();
    } catch (e) { setError(e.message); }
  }

  const visibles = filtrar(mails || [], q, (m) => [m.para, m.asunto, TIPOS[m.tipo], m.estado]);

  return (
    <section className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <div>
        <h2 className="text-lg font-bold text-violeta">Mails</h2>
        <p className="text-xs text-gris">Registro de los avisos que genera FitMesh. “Simulado” significa que el servidor está en modo consola y no envió nada de verdad.</p>
        </div>
        <button onClick={revisarAvisos} className="shrink-0 rounded-full bg-lavanda border border-tinta px-4 py-1.5 text-sm font-medium">Revisar avisos ahora</button>
      </div>
      {aviso && <p className="text-sm text-violeta">{aviso}</p>}
      {error && <p className="text-naranja text-sm">{error}</p>}
      {mails && mails.length > 0 && <Buscador valor={q} alCambiar={setQ} placeholder="Buscar por destinatario, asunto, tipo o estado" />}
      {mails && mails.length === 0 && <p className="text-gris text-sm">Todavía no se generó ningún mail.</p>}
      {mails && mails.length > 0 && visibles.length === 0 && <SinResultados consulta={q} />}
      <ul className="space-y-2">
        {visibles.map((m) => {
          const [etiqueta, color] = ESTADOS[m.estado] || [m.estado, 'bg-lavanda'];
          return (
            <li key={m.id} className="rounded-2xl border border-lavanda p-3">
              <button type="button" onClick={() => setAbierto(abierto === m.id ? null : m.id)} className="w-full text-left flex items-start justify-between gap-2">
                <span className="min-w-0">
                  <span className="block text-sm font-medium text-tinta truncate">{m.asunto}</span>
                  <span className="block text-xs text-gris truncate">{TIPOS[m.tipo] || m.tipo} · {m.para} · {fechaCorta(m.creadoEn.slice(0, 10))} {m.creadoEn.slice(11, 16)}</span>
                </span>
                <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs border border-tinta ${color}`}>{etiqueta}</span>
              </button>
              {abierto === m.id && (
                <div className="mt-2 space-y-1">
                  <pre className="whitespace-pre-wrap font-sans text-sm text-tinta bg-lav-clara rounded-xl p-3">{m.texto}</pre>
                  {m.error && <p className="text-xs text-naranja">Error: {m.error}</p>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
