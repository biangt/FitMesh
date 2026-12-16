/** @fileoverview Pantalla de inicio de sesión. */

import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import AuthLayout, { estiloBoton, estiloInput } from '../components/AuthLayout.jsx';
import { Link } from 'react-router-dom';
import CampoContrasena from '../components/CampoContrasena.jsx';
import { destinoPara, useAuth } from '../context/AuthContext.jsx';

/** @returns {JSX.Element} */
export default function Login() {
  const { usuario, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (usuario) return <Navigate to={destinoPara(usuario)} replace />;

  /** @param {React.FormEvent} e */
  async function enviar(e) {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      const u = await login(email, password);
      navigate(destinoPara(u), { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <AuthLayout pestana="login">
      <form onSubmit={enviar} className="space-y-4">
        <input className={estiloInput} type="email" placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        <CampoContrasena autoComplete="current-password" placeholder="Contraseña" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {error && <p className="text-naranja text-sm">{error}</p>}
        <button className={estiloBoton} disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
        <Link to="/olvide" className="block text-center text-sm text-gris underline">¿Olvidaste tu contraseña?</Link>
      </form>
    </AuthLayout>
  );
}
