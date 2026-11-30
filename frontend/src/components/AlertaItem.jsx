import { fmtFechaHora } from '../lib/format.js';
import { Badge } from './ui.jsx';

/** Una alerta (episodio fuera de rango). Severidad y vigencia se indican con texto e icono. */
export default function AlertaItem({ alerta }) {
  const alta = alerta.severidad === 'ALTA';
  return (
    <li className="flex flex-wrap items-start gap-3 rounded-lg border border-stone-200 bg-white p-4">
      <Badge tono={alta ? 'critico' : 'aviso'} icono={alta ? '⛔' : '⚠'}>
        Severidad {alta ? 'alta' : 'media'}
      </Badge>
      <div className="min-w-0 flex-1">
        <p className="font-medium">{alerta.mensaje}</p>
        <p className="mt-0.5 text-sm text-stone-600">
          {fmtFechaHora(alerta.fechaInicio)}
          {alerta.fechaFin !== alerta.fechaInicio &&
            ` → ${fmtFechaHora(alerta.fechaFin)}`}{' '}
          · {alerta.lecturas} {alerta.lecturas === 1 ? 'medición' : 'mediciones'}
        </p>
      </div>
      {alerta.vigente ? (
        <Badge tono="aviso" icono="●">
          Vigente
        </Badge>
      ) : (
        <Badge icono="✓">Resuelta</Badge>
      )}
    </li>
  );
}
