/** @fileoverview Pantalla para pedir ingreso a una agrupación o usar el código de dueño. */

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { estiloBoton, estiloInput } from '../components/AuthLayout.jsx';
import PantallaBase from '../components/PantallaBase.jsx';
import { destinoPara, useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';

/** @returns {JSX.Element} */
export default function Unirme() {
  const { usuario, actualizarUsuario } = useAuth();
  const esProfe = usuario?.rol === 'entrenador';
  const [comoDueno, setComoDueno] = useState(false); // usar el código de dueño en lugar del de invitación
  const navigate = useNavigate();
  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  /** @param {React.FormEvent} e */
  async function enviar(e) {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      const ruta = comoDueno ? '/membresias/dueno' : '/membresias/solicitar';
      const { usuario: nuevo } = await api(ruta, { method: 'POST', body: { codigo } });
      actualizarUsuario(nuevo);
      navigate(destinoPara(nuevo), { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <PantallaBase titulo="Unirme a una agrupación">
      <p className="text-gris text-sm">
        {comoDueno
          ? 'Ingresá el código de dueño que te pasó el equipo de FitMesh. Tiene que ser para el mismo email con el que creaste esta cuenta.'
          : 'Pedile el código de invitación al dueño de tu agrupación.'}
      </p>
      <form onSubmit={enviar} className="space-y-3 text-left">
        <input className={estiloInput} placeholder={comoDueno ? 'Código de dueño' : 'Código de la agrupación'} value={codigo} onChange={(e) => setCodigo(e.target.value)} required />
        {error && <p className="text-naranja text-sm">{error}</p>}
        <button className={estiloBoton} disabled={enviando}>{enviando ? 'Enviando…' : comoDueno ? 'Quedar como dueño' : 'Pedir ingreso'}</button>
      </form>
      {esProfe && (
        <button type="button" onClick={() => { setComoDueno(!comoDueno); setError(''); setCodigo(''); }} className="text-sm text-gris underline">
          {comoDueno ? 'Volver al código de invitación' : 'Tengo un código de dueño'}
        </button>
      )}
    </PantallaBase>
  );
}
