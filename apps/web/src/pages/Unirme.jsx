import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { estiloBoton, estiloInput } from '../components/AuthLayout.jsx';
import PantallaBase from '../components/PantallaBase.jsx';
import { destinoPara, useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';

export default function Unirme() {
  const { actualizarUsuario } = useAuth();
  const navigate = useNavigate();
  const [codigo, setCodigo] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(e) {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      const { usuario } = await api('/membresias/solicitar', { method: 'POST', body: { codigo } });
      actualizarUsuario(usuario);
      navigate(destinoPara(usuario), { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <PantallaBase titulo="Unirme a una agrupación">
      <p className="text-gris text-sm">Pedile el código de invitación al dueño de tu agrupación.</p>
      <form onSubmit={enviar} className="space-y-3 text-left">
        <input className={estiloInput} placeholder="Código de la agrupación" value={codigo} onChange={(e) => setCodigo(e.target.value)} required />
        {error && <p className="text-naranja text-sm">{error}</p>}
        <button className={estiloBoton} disabled={enviando}>{enviando ? 'Enviando…' : 'Pedir ingreso'}</button>
      </form>
    </PantallaBase>
  );
}
