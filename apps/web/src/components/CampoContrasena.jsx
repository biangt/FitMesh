/** @fileoverview Campo de contraseña con opción de mostrarla. */

import { useState } from 'react';
import { estiloInput } from './AuthLayout.jsx';

/**
 * Campo de contraseña con el "ojito" para mostrarla u ocultarla.
 * Recibe las mismas propiedades que un <input> (value, onChange, placeholder, autoComplete, required...).
 * @param {object} props - Propiedades de un input.
 * @param {string} [props.className]
 * @returns {JSX.Element}
 */
export default function CampoContrasena({ className = '', ...resto }) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input {...resto} className={`${className || estiloInput} pr-12`} type={visible ? 'text' : 'password'} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        aria-pressed={visible}
        title={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
        className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full text-gris hover:text-violeta"
      >
        {visible ? (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94" />
            <path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
            <path d="M14.12 14.12a3 3 0 1 1-4.24-4.24" />
            <line x1="1" y1="1" x2="23" y2="23" />
          </svg>
        ) : (
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
        )}
      </button>
    </div>
  );
}
