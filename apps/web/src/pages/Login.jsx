import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import AuthLayout, { estiloBoton, estiloInput } from '../components/AuthLayout.jsx';
import { destinoPara, useAuth } from '../context/AuthContext.jsx';

export default function Login() {
  const { usuario, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState(false);
  const [enviando, setEnviando] = useState(false);

  if (usuario) return <Navigate to={destinoPara(usuario)} replace />;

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
        <input className={estiloInput} type="password" placeholder="Contraseña" value={password} onChange={(e) => setPassword(e.target.value)} required />
        {error && <p className="text-naranja text-sm">{error}</p>}
        <button className={estiloBoton} disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
        <button type="button" onClick={() => setAviso(true)} className="block mx-auto text-sm text-gris underline">
          ¿Olvidaste tu contraseña?
        </button>
        {aviso && <p className="text-sm text-gris text-center">Próximamente. Por ahora, pedile ayuda a tu agrupación.</p>}
      </form>
    </AuthLayout>
  );
}
