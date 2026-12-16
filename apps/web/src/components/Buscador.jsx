/** @fileoverview Caja de búsqueda con lupa y botón para borrar. Es "controlada": el panel guarda el texto y filtra. */

/**
 * @param {object} props
 * @param {string} props.valor
 * @param {function(string): void} props.alCambiar
 * @param {string} [props.placeholder]
 * @returns {JSX.Element}
 */
export default function Buscador({ valor, alCambiar, placeholder = 'Buscar…' }) {
  return (
    <div className="relative flex-1 min-w-0">
      <svg aria-hidden="true" viewBox="0 0 20 20" className="absolute left-4 top-1/2 -translate-y-1/2 size-4 text-gris" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
        <circle cx="8.5" cy="8.5" r="5.5" /><path d="M13 13l4 4" />
      </svg>
      <input type="search" value={valor} onChange={(e) => alCambiar(e.target.value)} placeholder={placeholder} aria-label={placeholder}
        className="w-full rounded-full border border-lavanda bg-lav-clara pl-10 pr-9 py-2.5 text-sm outline-none focus:border-violeta [&::-webkit-search-cancel-button]:hidden" />
      {valor && (
        <button type="button" onClick={() => alCambiar('')} aria-label="Borrar búsqueda"
          className="absolute right-2 top-1/2 -translate-y-1/2 size-6 rounded-full text-gris text-base leading-none">×</button>
      )}
    </div>
  );
}

/**
 * Mensaje cuando la búsqueda no encuentra nada
 * @param {object} props
 * @param {string} props.consulta
 * @returns {JSX.Element}
 */
export function SinResultados({ consulta }) {
  return <p className="text-sm text-gris">Nada coincide con “{consulta}”.</p>;
}
