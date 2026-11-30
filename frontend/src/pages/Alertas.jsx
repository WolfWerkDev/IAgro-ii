import { useState } from 'react';
import { obtenerAlertas } from '../api/services.js';
import AlertaItem from '../components/AlertaItem.jsx';
import { EmptyState, ErrorBox, PageHeader, Spinner } from '../components/ui.jsx';
import { useFinca } from '../context/FincaContext.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { fmtHora } from '../lib/format.js';

export default function Alertas() {
  const { fincaActual } = useFinca();
  const [soloVigentes, setSoloVigentes] = useState(false);
  const fincaId = fincaActual?.id;
  const { datos, error, cargando, actualizadoEn, recargar } = useFetch(
    (s) => obtenerAlertas(fincaId, s),
    [fincaId],
    {
      habilitado: Boolean(fincaId),
      intervalo: 30000,
    },
  );

  if (!fincaActual)
    return (
      <EmptyState
        titulo="Selecciona o crea una finca"
        accion={{ to: '/fincas', texto: 'Ir a mis fincas' }}
      />
    );

  const lista = (datos ?? []).filter((a) => !soloVigentes || a.vigente);

  return (
    <>
      <PageHeader titulo={`Alertas · ${fincaActual.nombre}`}>
        <label className="flex items-center gap-2 text-sm font-medium">
          <input
            type="checkbox"
            checked={soloVigentes}
            onChange={(e) => setSoloVigentes(e.target.checked)}
            className="h-4 w-4 accent-green-700"
          />
          Solo vigentes
        </label>
      </PageHeader>
      <p className="mb-4 text-sm text-stone-600">
        Se generan cuando una variable sale de su rango recomendado. Se muestran las
        últimas 24 horas
        {actualizadoEn && ` · actualizado ${fmtHora(actualizadoEn)}`}.
      </p>
      {error && <ErrorBox mensaje={error} onReintentar={recargar} />}
      {cargando && !datos && <Spinner />}
      {datos && lista.length === 0 && (
        <p className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-green-900">
          <span aria-hidden="true">✓ </span>No hay alertas
          {soloVigentes ? ' vigentes' : ' en las últimas 24 horas'}.
        </p>
      )}
      <ul className="space-y-2">
        {lista.map((a) => (
          <AlertaItem key={a.id} alerta={a} />
        ))}
      </ul>
    </>
  );
}
