/** @fileoverview Campos para elegir y repetir una contraseña nueva. */

import CampoContrasena from './CampoContrasena.jsx';
import { REGLAS } from '../utils/password.js';

/**
 * Contraseña escrita dos veces, con la lista de requisitos que se tildan a medida que se cumplen.
 * @param {object} props
 * @param {string} props.password
 * @param {string} props.confirmar
 * @param {function({password: string, confirmar: string}): void} props.alCambiar
 * @param {string} [props.placeholder]
 * @returns {JSX.Element}
 */
export default function NuevaContrasena({ password, confirmar, alCambiar, placeholder = 'Contraseña' }) {
  const hayTexto = password.length > 0;
  const noCoinciden = confirmar.length > 0 && password !== confirmar;
  return (
    <div className="space-y-3">
      <CampoContrasena autoComplete="new-password" placeholder={placeholder} value={password}
        onChange={(e) => alCambiar({ password: e.target.value, confirmar })} required />
      {hayTexto && (
        <ul className="grid gap-1 text-xs pl-1" aria-label="Requisitos de la contraseña">
          {REGLAS.map((r) => (
            <li key={r.id} className={r.ok(password) ? 'text-emerald-700' : 'text-gris'}>
              {r.ok(password) ? '✓' : '○'} {r.texto}
            </li>
          ))}
        </ul>
      )}
      <CampoContrasena autoComplete="new-password" placeholder="Repetí la contraseña" value={confirmar}
        onChange={(e) => alCambiar({ password, confirmar: e.target.value })} required />
      {noCoinciden && <p className="text-naranja text-xs pl-1">Las contraseñas no coinciden.</p>}
      {confirmar.length > 0 && !noCoinciden && password === confirmar && <p className="text-xs pl-1 text-emerald-700">✓ Las contraseñas coinciden.</p>}
    </div>
  );
}
