/** @fileoverview Pantalla para elegir una contraseña nueva desde el link del mail. */

import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import AuthLayout, { estiloBoton } from '../components/AuthLayout.jsx';
import NuevaContrasena from '../components/NuevaContrasena.jsx';
import { api } from '../services/api.js';
import { contrasenaValida } from '../utils/password.js';

/**
 * Paso 2: la persona llega desde el link del mail y elige una contraseña nueva (escrita dos veces).
 * @returns {JSX.Element}
 */
export default function Restablecer() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const [c, setC] = useState({ password: '', confirmar: '' });
  const [hecho, setHecho] = useState(false);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  /** @param {React.FormEvent} e */
  async function enviar(e) {
    e.preventDefault();
    setError('');
    if (!contrasenaValida(c.password, c.confirmar)) { setError('Revisá los requisitos y que las dos contraseñas sean iguales.'); return; }
    setEnviando(true);
    try {
      await api('/auth/restablecer', { method: 'POST', body: { token, password: c.password, confirmarPassword: c.confirmar } });
      setHecho(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  if (!token) {
    return (
      <AuthLayout pestana="login">
        <div className="space-y-4 text-center">
          <p className="text-sm text-gris">Este link no es válido. Pedí uno nuevo desde “¿Olvidaste tu contraseña?”.</p>
          <Link to="/olvide" className="inline-block text-sm underline text-gris">Pedir un link nuevo</Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout pestana="login">
      {hecho ? (
        <div className="space-y-4 text-center">
          <h2 className="text-lg font-bold text-violeta">¡Listo! Cambiaste tu contraseña</h2>
          <Link to="/login" className={`${estiloBoton} block`}>Iniciar sesión</Link>
        </div>
      ) : (
        <form onSubmit={enviar} className="space-y-4">
          <h2 className="text-lg font-bold text-violeta">Elegí una contraseña nueva</h2>
          <NuevaContrasena password={c.password} confirmar={c.confirmar} alCambiar={setC} placeholder="Contraseña nueva" />
          {error && <p className="text-naranja text-sm">{error}</p>}
          <button className={estiloBoton} disabled={enviando || !contrasenaValida(c.password, c.confirmar)}>{enviando ? 'Guardando…' : 'Cambiar contraseña'}</button>
          {error.includes('link') && <Link to="/olvide" className="block text-center text-sm underline text-gris">Pedir un link nuevo</Link>}
        </form>
      )}
    </AuthLayout>
  );
}
