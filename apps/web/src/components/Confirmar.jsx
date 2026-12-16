/** @fileoverview Ventana de confirmación reutilizable. */

import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Ventana de confirmación PROPIA del sistema (reemplaza al window.confirm del navegador, que se ve ajeno).
 * Uso:
 *   const [confirmar, dialogo] = useConfirmar();
 *   if (!(await confirmar({ titulo: '¿Eliminar?', texto: '…', boton: 'Eliminar', peligro: true }))) return;
 *   ...y en el JSX: {dialogo}
 * "opciones" permite mostrar varias salidas (por ejemplo, cuando dos planes se cruzan): confirmar({ opciones: [{ valor, texto }] })
 * devuelve el valor elegido, o null si cancela.
 * @returns {[function(object): Promise<*>, ?JSX.Element]} La función para preguntar y el diálogo a dibujar.
 */
export function useConfirmar() {
  const [pedido, setPedido] = useState(null);

  const confirmar = useCallback(
    (datos) => new Promise((resolver) => setPedido({ ...datos, resolver })),
    []
  );
  /** Cierra el diálogo y entrega la respuesta. */
  const cerrar = (resultado) => {
    pedido?.resolver(resultado);
    setPedido(null);
  };

  const dialogo = pedido ? <Dialogo pedido={pedido} alCerrar={cerrar} /> : null;
  return [confirmar, dialogo];
}

/**
 * La ventana: se cierra con Escape o tocando afuera.
 * @param {object} props
 * @param {object} props.pedido - titulo, texto, boton, cancelar, peligro y opciones.
 * @param {function(*): void} props.alCerrar
 * @returns {JSX.Element}
 */
function Dialogo({ pedido, alCerrar }) {
  const { titulo, texto, boton = 'Aceptar', cancelar = 'Cancelar', peligro, opciones } = pedido;
  const primero = useRef(null);

  useEffect(() => {
    primero.current?.focus();
    const alTeclear = (e) => { if (e.key === 'Escape') alCerrar(opciones ? null : false); };
    window.addEventListener('keydown', alTeclear);
    return () => window.removeEventListener('keydown', alTeclear);
  });

  const vacio = opciones ? null : false;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-tinta/50 p-4" onClick={() => alCerrar(vacio)}>
      <div role="dialog" aria-modal="true" aria-labelledby="confirmar-titulo"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm space-y-3 rounded-[22px] border border-tinta bg-white p-5 text-left shadow-xl">
        <h2 id="confirmar-titulo" className="font-semibold text-violeta">{titulo}</h2>
        {texto && <p className="text-sm text-gris whitespace-pre-line">{texto}</p>}
        <div className="flex flex-col gap-2 pt-1">
          {opciones ? opciones.map((o, i) => (
            <button key={o.valor} ref={i === 0 ? primero : null} type="button" onClick={() => alCerrar(o.valor)}
              className="rounded-full border border-tinta bg-verde px-4 py-2 text-sm font-medium">{o.texto}</button>
          )) : (
            <button ref={primero} type="button" onClick={() => alCerrar(true)}
              className={`rounded-full px-4 py-2 text-sm font-semibold ${peligro ? 'bg-naranja text-white' : 'bg-violeta text-crema'}`}>{boton}</button>
          )}
          <button type="button" onClick={() => alCerrar(vacio)}
            className="rounded-full border border-tinta px-4 py-2 text-sm">{cancelar}</button>
        </div>
      </div>
    </div>
  );
}
