/** @fileoverview Pantalla para pedir la recuperación de la contraseña. */

import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthLayout, { estiloBoton, estiloInput } from '../components/AuthLayout.jsx';
import { api } from '../services/api.js';

/**
 * Paso 1 de recuperar la contraseña: se pide el email y se manda un link por mail.
 * @returns {JSX.Element}
 */
export default function Olvide() {
  const [email, setEmail] = useState('');
  const [enviado, setEnviado] = useState(false);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  /** @param {React.FormEvent} e */
  async function enviar(e) {
    e.preventDefault();
    setError(''); setEnviando(true);
    try {
      await api('/auth/olvide', { method: 'POST', body: { email } });
      setEnviado(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <AuthLayout pestana="login">
      {enviado ? (
        <div className="space-y-4 text-center">
          <h2 className="text-lg font-bold text-violeta">Revisá tu correo</h2>
          <p className="text-sm text-gris">Si ese email tiene una cuenta, te mandamos un link para elegir una contraseña nueva. Sirve durante 1 hora. Mirá también la carpeta de spam.</p>
          <Link to="/login" className="inline-block text-sm underline text-gris">Volver a iniciar sesión</Link>
        </div>
      ) : (
        <form onSubmit={enviar} className="space-y-4">
          <h2 className="text-lg font-bold text-violeta">Recuperar contraseña</h2>
          <p className="text-sm text-gris">Escribí el email de tu cuenta y te mandamos un link para cambiarla.</p>
          <input className={estiloInput} type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          {error && <p className="text-naranja text-sm">{error}</p>}
          <button className={estiloBoton} disabled={enviando}>{enviando ? 'Enviando…' : 'Enviarme el link'}</button>
          <Link to="/login" className="block text-center text-sm underline text-gris">Volver</Link>
        </form>
      )}
    </AuthLayout>
  );
}
