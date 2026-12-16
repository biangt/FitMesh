/** @fileoverview Gráfico de la evolución del peso. */

/** Abreviaturas de los meses. */
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
/** "2026-11" se muestra como "nov 26". */
const etiquetaMes = (mes) => `${MESES[Number(mes.slice(5, 7)) - 1]} ${mes.slice(2, 4)}`;

/**
 * Gráfico de dos ejes: abajo los meses, a la izquierda el peso (kg). Un punto por mes (promedio).
 * @param {object} props
 * @param {Array<{mes: string, kg: number, registros: number}>} props.datos
 * @returns {JSX.Element}
 */
export default function GraficoPeso({ datos }) {
  const W = 560, H = 240, izq = 46, der = 16, arr = 16, aba = 36;
  const kgs = datos.map((d) => d.kg);
  // Eje Y con margen y marcas "redondas" (cada 1, 2 o 5 kg según el rango)
  let min = Math.min(...kgs), max = Math.max(...kgs);
  const paso = max - min <= 4 ? 1 : max - min <= 10 ? 2 : 5;
  min = Math.floor((min - 0.5) / paso) * paso;
  max = Math.ceil((max + 0.5) / paso) * paso;
  const marcas = [];
  for (let v = min; v <= max; v += paso) marcas.push(v);

  const ancho = W - izq - der, alto = H - arr - aba;
  const margen = 28; // aire a los costados para que no se corten las etiquetas
  /** Posición horizontal del punto i. */
  const x = (i) => izq + margen + (datos.length === 1 ? (ancho - 2 * margen) / 2 : (i * (ancho - 2 * margen)) / (datos.length - 1));
  /** Posición vertical de un peso. */
  const y = (kg) => arr + alto - ((kg - min) / (max - min)) * alto;
  const linea = datos.map((d, i) => `${x(i)},${y(d.kg)}`).join(' ');

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Evolución mensual del peso">
      {marcas.map((v) => (
        <g key={v}>
          <line x1={izq} x2={W - der} y1={y(v)} y2={y(v)} stroke="#E6E5F2" />
          <text x={izq - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#6B6A88">{v}</text>
        </g>
      ))}
      <line x1={izq} x2={izq} y1={arr} y2={arr + alto} stroke="#2B2A45" />
      <line x1={izq} x2={W - der} y1={arr + alto} y2={arr + alto} stroke="#2B2A45" />
      <text x={12} y={arr + alto / 2} fontSize="11" fill="#6B6A88" transform={`rotate(-90 12 ${arr + alto / 2})`} textAnchor="middle">Peso (kg)</text>
      {datos.length > 1 && <polyline points={linea} fill="none" stroke="#504E76" strokeWidth="2.5" strokeLinejoin="round" />}
      {datos.map((d, i) => (
        <g key={d.mes}>
          <circle cx={x(i)} cy={y(d.kg)} r="5" fill={i === datos.length - 1 ? '#F1642E' : '#504E76'} stroke="#fff" strokeWidth="2">
            <title>{`${etiquetaMes(d.mes)}: ${String(d.kg).replace('.', ',')} kg (${d.registros} ${d.registros === 1 ? 'registro' : 'registros'})`}</title>
          </circle>
          <text x={x(i)} y={y(d.kg) - 10} textAnchor="middle" fontSize="11" fontWeight="600" fill="#2B2A45">{String(d.kg).replace('.', ',')}</text>
          <text x={x(i)} y={arr + alto + 18} textAnchor="middle" fontSize="11" fill="#6B6A88">{etiquetaMes(d.mes)}</text>
        </g>
      ))}
    </svg>
  );
}
