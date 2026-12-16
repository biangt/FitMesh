/** @fileoverview Pantalla que se muestra cuando la agrupación está suspendida. */

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PantallaBase from '../components/PantallaBase.jsx';
import { destinoPara, useAuth } from '../context/AuthContext.jsx';

/**
 * Pantalla que ven profes y alumnos cuando su agrupación está suspendida.
 * @returns {JSX.Element}
 */
export default function Suspendida() {
  const { usuario, refrescar } = useAuth();
  const navigate = useNavigate();
  const [mensaje, setMensaje] = useState('');

  /** Vuelve a consultar si ya la reactivaron. */
  async function reintentar() {
    setMensaje('');
    try {
      const nuevo = await refrescar();
      if (nuevo.membresia?.agrupacionEstado === 'suspendida') setMensaje('Sigue suspendida.');
      else navigate(destinoPara(nuevo), { replace: true });
    } catch (e) {
      setMensaje(e.message);
    }
  }

  return (
    <PantallaBase titulo="Agrupación suspendida">
      <p className="text-gris text-sm">
        <b>{usuario.membresia?.agrupacionNombre}</b> está suspendida y por ahora no se puede usar FitMesh.
        {usuario.membresia?.esDueno
          ? ' Comunicate con FitMesh para regularizar la suscripción.'
          : ' Consultá con el dueño de la agrupación.'}
      </p>
      <p className="text-xs text-gris">Tus datos y planes siguen guardados: vuelven a estar disponibles cuando se reactive.</p>
      {mensaje && <p className="text-sm text-violeta">{mensaje}</p>}
      <button onClick={reintentar} className="rounded-full bg-violeta text-crema px-5 py-2 text-sm">Volver a probar</button>
    </PantallaBase>
  );
}
