/** @fileoverview Marco común de las pantallas simples. */

import { useAuth } from '../context/AuthContext.jsx';

/**
 * Pantalla provisoria: saluda y permite cerrar sesión. Se reemplaza al construir cada panel.
 * @param {object} props
 * @param {string} props.titulo
 * @param {React.ReactNode} props.children
 * @returns {JSX.Element}
 */
export default function PantallaBase({ titulo, children }) {
  const { usuario, logout } = useAuth();
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="max-w-md w-full rounded-[22px] border border-tinta bg-white p-8 text-center space-y-3">
        <h1 className="text-2xl font-bold text-violeta">{titulo}</h1>
        <p className="text-gris">Hola, {usuario?.nombre}.</p>
        {children}
        <button onClick={logout} className="rounded-full border border-tinta px-5 py-2 text-sm">Cerrar sesión</button>
      </div>
    </div>
  );
}
