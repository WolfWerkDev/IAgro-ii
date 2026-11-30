import { estadoDeValor } from '../lib/variables.js';
import { fmtNumero } from '../lib/format.js';
import { Badge, Card } from './ui.jsx';

const ESTADOS = {
  NORMAL: { tono: 'ok', icono: '✓', texto: 'En rango' },
  BAJO: { tono: 'aviso', icono: '▼', texto: 'Por debajo del rango' },
  ALTO: { tono: 'aviso', icono: '▲', texto: 'Por encima del rango' },
};

/** Tarjeta con el último valor de una variable y su estado frente al umbral. */
export default function MetricCard({ etiqueta, valor, unidad, umbral }) {
  const estado = ESTADOS[estadoDeValor(valor, umbral)];
  return (
    <Card aria-label={etiqueta}>
      <p className="text-sm font-medium text-stone-600">{etiqueta}</p>
      <p className="mt-1 text-4xl font-bold tabular-nums tracking-tight">
        {valor == null ? '—' : fmtNumero(valor)}
        <span className="ml-1 text-xl font-medium text-stone-500">{unidad}</span>
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        {valor != null && (
          <Badge tono={estado.tono} icono={estado.icono}>
            {estado.texto}
          </Badge>
        )}
        {umbral && (
          <span className="text-xs text-stone-500">
            Rango: {umbral.min}–{umbral.max} {unidad}
          </span>
        )}
      </div>
    </Card>
  );
}
