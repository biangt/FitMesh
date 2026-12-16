/**
 * @fileoverview Avance del plan, aparte de su estado: "50% completado" con una barra.
 * progreso = { total, hechas, omitidas, porcentaje }. Si el plan no tiene sesiones de entrenamiento, no se muestra.
 */

/**
 * @param {object} props
 * @param {{total: number, hechas: number, omitidas: number, porcentaje: number}} props.progreso
 * @param {boolean} [props.compacto=false]
 * @returns {?JSX.Element}
 */
export default function BarraProgreso({ progreso, compacto = false }) {
  if (!progreso || !progreso.total) return null;
  const { total, hechas, omitidas, porcentaje } = progreso;
  const barra = (
    <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={porcentaje} aria-label={`${porcentaje}% completado`}
      className={`overflow-hidden rounded-full bg-lav-fondo ${compacto ? 'h-1.5 w-24' : 'h-2.5 w-full'}`}>
      <div className="h-full rounded-full bg-verde transition-all" style={{ width: `${porcentaje}%` }} />
    </div>
  );
  if (compacto) {
    return (
      <span className="inline-flex items-center gap-2 align-middle" title={`${hechas} de ${total} sesiones hechas`}>
        {barra}<span className="text-xs text-violeta">{porcentaje}% completado</span>
      </span>
    );
  }
  return (
    <div className="space-y-1">
      <div className="flex items-baseline justify-between gap-2 text-xs">
        <span className="font-medium text-violeta">{porcentaje}% completado</span>
        <span className="text-gris">{hechas} de {total} sesiones{omitidas ? ` · ${omitidas} omitida${omitidas > 1 ? 's' : ''}` : ''}</span>
      </div>
      {barra}
    </div>
  );
}
