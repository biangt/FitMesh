/** @fileoverview Opción para dejar la agrupación. */

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useConfirmar } from './Confirmar.jsx';
import { destinoPara, useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';
import { limpiarDatosOffline } from '../utils/pwa.js';

/**
 * Botón discreto al pie para dejar la agrupación (alumnos y profesores). La persona dueña no puede: ve un aviso.
 * @returns {?JSX.Element}
 */
export default function SalirDeAgrupacion() {
  const { usuario, actualizarUsuario } = useAuth();
  const navigate = useNavigate();
  const [confirmar, dialogo] = useConfirmar();
  const [error, setError] = useState('');
  const [saliendo, setSaliendo] = useState(false);
  const m = usuario.membresia;
  if (!m || m.estado !== 'activa') return null;

  if (m.esDueno) {
    return (
      <p className="text-xs text-gris text-center px-4">
        Sos la persona dueña, por eso no podés dejar la agrupación: primero hay que traspasar la titularidad a otro profesor.
      </p>
    );
  }

  const esAlumno = usuario.rol === 'atleta';

  /** Pide confirmación, deja la agrupación y redirige. */
  async function salir() {
    setError('');
    const ok = await confirmar({
      titulo: `¿Dejar ${m.agrupacionNombre}?`,
      texto: esAlumno
        ? 'Dejás de ver tu plan y tu profe te saca de su lista. Tus planes activos se cancelan y tus datos quedan guardados.\n\nPara volver tenés que pedir ingreso con el código y que te aprueben de nuevo.'
        : 'Tus alumnos asignados pasan a "Sin asignar" y se les avisa por mail.\n\nPara volver tenés que pedir ingreso con el código y que la persona dueña te apruebe de nuevo.',
      boton: 'Sí, dejar la agrupación',
      peligro: true,
    });
    if (!ok) return;
    setSaliendo(true);
    try {
      const { usuario: nuevo } = await api('/membresias/salir', { method: 'POST' });
      limpiarDatosOffline(); // lo guardado para uso sin conexión era de la agrupación que dejó
      actualizarUsuario(nuevo);
      navigate(destinoPara(nuevo), { replace: true });
    } catch (e) {
      setError(e.message);
      setSaliendo(false);
    }
  }

  return (
    <div className="text-center space-y-1">
      <button onClick={salir} disabled={saliendo} className="text-sm text-gris underline underline-offset-2 disabled:opacity-50">
        {saliendo ? 'Saliendo…' : 'Dejar la agrupación'}
      </button>
      {error && <p className="text-naranja text-sm">{error}</p>}
      {dialogo}
    </div>
  );
}
