import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import AuthLayout, { estiloBoton, estiloInput } from '../components/AuthLayout.jsx';
import { destinoPara, useAuth } from '../context/AuthContext.jsx';

export default function Registro() {
  const { usuario, registrar } = useAuth();
  const navigate = useNavigate();
  const [rol, setRol] = useState('atleta');
  const [tieneCodigo, setTieneCodigo] = useState(false);
  const [f, setF] = useState({ nombre: '', email: '', password: '', codigoDueno: '' });
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  if (usuario) return <Navigate to={destinoPara(usuario)} replace />;

  const cambiar = (campo) => (e) => setF({ ...f, [campo]: e.target.value });

  async function enviar(e) {
    e.preventDefault();
    setError('');
    setEnviando(true);
    try {
      const datos = { nombre: f.nombre, email: f.email, password: f.password, rol };
      if (rol === 'entrenador' && tieneCodigo) datos.codigoDueno = f.codigoDueno;
      const u = await registrar(datos);
      navigate(destinoPara(u), { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setEnviando(false);
    }
  }

  const botonRol = (valor, texto) => (
    <button type="button" onClick={() => setRol(valor)}
      className={`flex-1 rounded-full py-2 text-sm font-medium border ${rol === valor ? 'bg-violeta text-crema border-violeta' : 'border-lavanda text-gris'}`}>
      {texto}
    </button>
  );

  return (
    <AuthLayout pestana="registro">
      <form onSubmit={enviar} className="space-y-4">
        <div className="flex gap-2">{botonRol('atleta', 'Soy alumno')}{botonRol('entrenador', 'Soy profesor')}</div>
        <input className={estiloInput} placeholder="Nombre completo" value={f.nombre} onChange={cambiar('nombre')} required />
        <input className={estiloInput} type="email" placeholder="Email" value={f.email} onChange={cambiar('email')} required />
        <input className={estiloInput} type="password" placeholder="Contraseña" value={f.password} onChange={cambiar('password')} required />
        {rol === 'entrenador' && (
          <label className="flex items-center gap-2 text-sm text-gris">
            <input type="checkbox" checked={tieneCodigo} onChange={(e) => setTieneCodigo(e.target.checked)} />
            Tengo código de dueño
          </label>
        )}
        {rol === 'entrenador' && tieneCodigo && (
          <input className={estiloInput} placeholder="Código de dueño (XXXX-XXXX)" value={f.codigoDueno} onChange={cambiar('codigoDueno')} required />
        )}
        {error && <p className="text-naranja text-sm">{error}</p>}
        <button className={estiloBoton} disabled={enviando}>{enviando ? 'Creando…' : 'Crear cuenta'}</button>
      </form>
    </AuthLayout>
  );
}
