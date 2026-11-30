import { Navigate } from 'react-router-dom';
import { destinoPara, useAuth } from '../context/AuthContext.jsx';

// Deja pasar solo si hay sesión y el rol coincide; si no, te manda a donde corresponde.
export default function RutaProtegida({ rol, children, permiteSuspendida = false }) {
  const { usuario } = useAuth();
  if (!usuario) return <Navigate to="/login" replace />;
  if (rol && usuario.rol !== rol) return <Navigate to={destinoPara(usuario)} replace />;
  // Si su agrupación está suspendida, solo puede ver la pantalla de aviso.
  if (!permiteSuspendida && usuario.membresia?.agrupacionEstado === 'suspendida') return <Navigate to="/suspendida" replace />;
  return children;
}
