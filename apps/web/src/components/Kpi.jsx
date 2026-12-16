/**
 * @fileoverview Cuadro de dato para los tableros: título chico, valor grande, línea de apoyo y (opcional) barra de progreso.
 * resaltar = cuadro oscuro para el dato principal. barra = número de 0 a 1 (0,8 = 80%).
 */

/**
 * @param {object} props
 * @param {string} props.titulo
 * @param {React.ReactNode} props.valor
 * @param {string} [props.sub]
 * @param {boolean} [props.resaltar=false]
 * @param {?number} [props.barra=null]
 * @returns {JSX.Element}
 */
export default function Kpi({ titulo, valor, sub, resaltar = false, barra = null }) {
  const color = barra === null ? '' : barra >= 1 ? 'bg-naranja' : barra >= 0.8 ? 'bg-durazno' : 'bg-verde';
  return (
    <div className={`rounded-2xl p-3 space-y-0.5 ${resaltar ? 'bg-violeta text-crema' : 'bg-lav-fondo'}`}>
      <p className={`text-xs ${resaltar ? 'text-lavanda' : 'text-gris'}`}>{titulo}</p>
      <p className="text-lg font-bold leading-tight">{valor}</p>
      {barra !== null && (
        <div className="h-1.5 rounded-full bg-white overflow-hidden" role="progressbar" aria-valuenow={Math.round(barra * 100)} aria-valuemin={0} aria-valuemax={100}>
          <div className={`h-full rounded-full ${color}`} style={{ width: `${Math.min(barra, 1) * 100}%` }} />
        </div>
      )}
      {sub && <p className={`text-xs ${resaltar ? 'text-lavanda' : 'text-gris'}`}>{sub}</p>}
    </div>
  );
}
