import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PantallaBase from '../components/PantallaBase.jsx';
import { destinoPara, useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';

export default function SolicitudPendiente() {
  const { usuario, refrescar, actualizarUsuario } = useAuth();
  const navigate = useNavigate();
  const [mensaje, setMensaje] = useState('');

  async function actualizar() {
    const nuevo = await refrescar();
    if (nuevo.membresia?.estado === 'pendiente') setMensaje('Todavía está pendiente.');
    else navigate(destinoPara(nuevo), { replace: true });
  }

  async function cancelar() {
    const { usuario: nuevo } = await api('/membresias/mia', { method: 'DELETE' });
    actualizarUsuario(nuevo);
    navigate('/unirme', { replace: true });
  }

  return (
    <PantallaBase titulo="Solicitud pendiente">
      <p className="text-gris text-sm">
        Pediste entrar a <b>{usuario.membresia?.agrupacionNombre}</b>. Falta que el dueño la apruebe.
      </p>
      {mensaje && <p className="text-sm text-violeta">{mensaje}</p>}
      <div className="flex gap-2 justify-center">
        <button onClick={actualizar} className="rounded-full bg-violeta text-crema px-5 py-2 text-sm">Actualizar</button>
        <button onClick={cancelar} className="rounded-full border border-tinta px-5 py-2 text-sm">Cancelar solicitud</button>
      </div>
    </PantallaBase>
  );
}
