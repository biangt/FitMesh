/** @fileoverview Pantalla de espera mientras la solicitud está pendiente. */

import { useState } from 'react';
import { useActualizarCada } from '../utils/useActualizarCada.js';
import { useNavigate } from 'react-router-dom';
import PantallaBase from '../components/PantallaBase.jsx';
import { destinoPara, useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';

/** @returns {JSX.Element} */
export default function SolicitudPendiente() {
  const { usuario, refrescar, actualizarUsuario } = useAuth();
  const navigate = useNavigate();
  const [mensaje, setMensaje] = useState('');

  /** Consulta a mano si ya resolvieron la solicitud. */
  async function actualizar() {
    const nuevo = await refrescar();
    if (nuevo.membresia?.estado === 'pendiente') setMensaje('Todavía está pendiente.');
    else navigate(destinoPara(nuevo), { replace: true });
  }

  // Cada tanto mira sola si el dueño ya resolvió: así la pantalla nunca queda desactualizada
  useActualizarCada(async () => {
    try {
      const nuevo = await refrescar();
      if (nuevo.membresia?.estado !== 'pendiente') navigate(destinoPara(nuevo), { replace: true });
    } catch { /* sin señal: lo reintenta en la próxima vuelta */ }
  }, 10000);

  /** Cancela la solicitud de ingreso. */
  async function cancelar() {
    setMensaje('');
    try {
      const { usuario: nuevo } = await api('/membresias/mia', { method: 'DELETE' });
      actualizarUsuario(nuevo);
      navigate('/unirme', { replace: true });
    } catch (e) {
      // Casi siempre: el dueño la resolvió mientras tenías la pantalla abierta. Lo decimos y nos ponemos al día.
      setMensaje(e.message);
      try {
        const nuevo = await refrescar();
        if (nuevo.membresia?.estado !== 'pendiente') navigate(destinoPara(nuevo), { replace: true });
      } catch { /* sin señal */ }
    }
  }

  return (
    <PantallaBase titulo="Solicitud pendiente">
      <p className="text-gris text-sm">
        Pediste entrar a <b>{usuario.membresia?.agrupacionNombre}</b>. Falta que el dueño la apruebe.
      </p>
      {mensaje && <p className={`text-sm ${mensaje.startsWith('Todavía') ? 'text-violeta' : 'text-naranja'}`}>{mensaje}</p>}
      <div className="flex gap-2 justify-center">
        <button onClick={actualizar} className="rounded-full bg-violeta text-crema px-5 py-2 text-sm">Actualizar</button>
        <button onClick={cancelar} className="rounded-full border border-tinta px-5 py-2 text-sm">Cancelar solicitud</button>
      </div>
    </PantallaBase>
  );
}
