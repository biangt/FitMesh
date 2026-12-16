/** @fileoverview Diseño compartido de las pantallas de login y registro, y estilos de formularios. */

import { Link } from 'react-router-dom';
import AvisoSinConexion from './AvisoSinConexion.jsx';

/**
 * Marco común de Login y Registro: panel violeta a la izquierda, formulario a la derecha.
 * @param {object} props
 * @param {'login'|'registro'} props.pestana - Pestaña resaltada.
 * @param {React.ReactNode} props.children - El formulario.
 * @returns {JSX.Element}
 */
export default function AuthLayout({ pestana, children }) {
  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-4xl grid md:grid-cols-2 rounded-[22px] overflow-hidden border border-tinta bg-white">
        <div className="relative hidden md:flex flex-col justify-center bg-violeta text-crema p-10 overflow-hidden">
          <div className="absolute -top-10 -right-10 w-44 h-44 rounded-full bg-naranja" />
          <div className="absolute -bottom-12 -left-8 w-40 h-40 rounded-full bg-durazno" />
          <h1 className="relative text-4xl font-bold">FitMesh</h1>
          <p className="relative mt-3 text-lavanda">Tus rutinas, ordenadas. Entrenadores y atletas en un mismo lugar.</p>
        </div>
        <div className="p-8">
          <div className="flex gap-1 p-1 rounded-full bg-lav-suave mb-6">
            <Link to="/login" className={tab(pestana === 'login')}>Iniciar sesión</Link>
            <Link to="/registro" className={tab(pestana === 'registro')}>Crear cuenta</Link>
          </div>
          <div className="mb-4"><AvisoSinConexion corto /></div>
          {children}
        </div>
      </div>
    </div>
  );
}

/** Clases de una pestaña según esté activa o no. */
const tab = (activa) =>
  `flex-1 text-center rounded-full py-2 text-sm font-medium ${activa ? 'bg-violeta text-crema' : 'text-gris'}`;

/** Clases compartidas por los campos de texto. */
export const estiloInput =
  'w-full rounded-full border border-lavanda bg-lav-clara px-4 py-2.5 outline-none focus:border-violeta';
/** Cuadros de texto de varias líneas: borde redondeado FIJO (con rounded-full el radio crecía al estirar el cuadro y tapaba el texto) */
export const estiloTextarea =
  'w-full rounded-2xl border border-lavanda bg-lav-clara px-4 py-2.5 outline-none focus:border-violeta resize-y';
/** Clases del botón principal. */
export const estiloBoton =
  'w-full rounded-full bg-naranja text-white font-semibold py-2.5 disabled:opacity-60';
