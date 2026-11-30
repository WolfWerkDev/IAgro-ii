import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  obtenerAlertas,
  obtenerLecturas,
  obtenerUltimaLectura,
  obtenerUmbrales,
} from '../api/services.js';
import AlertaItem from '../components/AlertaItem.jsx';
import LecturasChart from '../components/LecturasChart.jsx';
import MetricCard from '../components/MetricCard.jsx';
import { Card, EmptyState, ErrorBox, PageHeader, Spinner } from '../components/ui.jsx';
import { useFinca } from '../context/FincaContext.jsx';
import { useFetch } from '../hooks/useFetch.js';
import { fmtFechaHora, fmtHora, hoyISO } from '../lib/format.js';
import {
  PRESETS,
  VARIABLES,
  calcularRango,
  validarRangoPersonalizado,
} from '../lib/variables.js';

const REFRESCO_ULTIMA_MS = 5000;
const REFRESCO_HISTORICO_MS = 30000;

export default function Dashboard() {
  const {
    fincaActual,
    cargando: cargandoFincas,
    error: errorFincas,
    recargar,
  } = useFinca();
  const [preset, setPreset] = useState('24h');
  const [personalizado, setPersonalizado] = useState({
    desde: hoyISO(-7),
    hasta: hoyISO(),
  });
  const [variable, setVariable] = useState('temperatura');

  const errorRango =
    preset === 'personalizado' ? validarRangoPersonalizado(personalizado) : null;
  const fincaId = fincaActual?.id;

  const umbrales = useFetch((s) => obtenerUmbrales(s), []);
  const ultima = useFetch((s) => obtenerUltimaLectura(fincaId, s), [fincaId], {
    habilitado: Boolean(fincaId),
    intervalo: REFRESCO_ULTIMA_MS,
  });
  const historico = useFetch(
    (s) => obtenerLecturas(fincaId, calcularRango(preset, personalizado), s),
    [fincaId, preset, personalizado.desde, personalizado.hasta],
    {
      habilitado: Boolean(fincaId) && !errorRango,
      intervalo: preset === 'personalizado' ? 0 : REFRESCO_HISTORICO_MS,
    },
  );
  const alertas = useFetch((s) => obtenerAlertas(fincaId, s), [fincaId], {
    habilitado: Boolean(fincaId),
    intervalo: REFRESCO_HISTORICO_MS,
  });

  const vigentes = useMemo(
    () => (alertas.datos ?? []).filter((a) => a.vigente),
    [alertas.datos],
  );
  const info = VARIABLES.find((v) => v.clave === variable);

  if (cargandoFincas) return <Spinner texto="Cargando tus fincas…" />;
  if (errorFincas) return <ErrorBox mensaje={errorFincas} onReintentar={recargar} />;
  if (!fincaActual) {
    return (
      <EmptyState
        titulo="Aún no tienes fincas"
        accion={{ to: '/fincas', texto: 'Registrar mi primera finca' }}
      >
        Registra una finca para ver sus lecturas, alertas y recibir asesoría
        personalizada.
      </EmptyState>
    );
  }

  return (
    <>
      <PageHeader titulo={fincaActual.nombre}>
        <p className="text-sm text-stone-600">
          {fincaActual.ubicacion} · {fincaActual.hectareas} ha
          {fincaActual.cultivos.length > 0 &&
            ` · ${fincaActual.cultivos.map((c) => c.nombre).join(', ')}`}
        </p>
      </PageHeader>

      {/* Última lectura (se refresca cada 5 s) */}
      <section aria-labelledby="titulo-ultima" className="mb-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 id="titulo-ultima" className="text-lg font-semibold">
            Última lectura
          </h2>
          <p
            className="flex items-center gap-2 text-sm text-stone-600"
            aria-live="polite"
          >
            <span
              className="inline-block h-2 w-2 rounded-full bg-green-600"
              aria-hidden="true"
            />
            {ultima.datos
              ? `Medido ${fmtFechaHora(ultima.datos.fecha)} · consultado ${fmtHora(ultima.actualizadoEn)}`
              : 'Sin datos'}
          </p>
        </div>
        {ultima.error && (
          <ErrorBox mensaje={ultima.error} onReintentar={ultima.recargar} />
        )}
        {ultima.cargando && !ultima.datos && <Spinner />}
        {ultima.datos && (
          <div className="grid gap-4 sm:grid-cols-3">
            {VARIABLES.map((v) => (
              <MetricCard
                key={v.clave}
                etiqueta={v.etiqueta}
                unidad={v.unidad}
                valor={ultima.datos[v.clave]}
                umbral={umbrales.datos?.[v.clave]}
              />
            ))}
          </div>
        )}
      </section>

      {/* Alertas vigentes */}
      <section aria-labelledby="titulo-alertas" className="mb-6">
        <div className="mb-3 flex items-center justify-between">
          <h2 id="titulo-alertas" className="text-lg font-semibold">
            Alertas vigentes
          </h2>
          <Link to="/alertas" className="text-sm font-medium text-green-800 underline">
            Ver todas
          </Link>
        </div>
        {alertas.error && (
          <ErrorBox mensaje={alertas.error} onReintentar={alertas.recargar} />
        )}
        {alertas.datos && vigentes.length === 0 && (
          <p className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-green-900">
            <span aria-hidden="true">✓ </span>Todas las variables están dentro de su
            rango.
          </p>
        )}
        {vigentes.length > 0 && (
          <ul className="space-y-2">
            {vigentes.slice(0, 3).map((a) => (
              <AlertaItem key={a.id} alerta={a} />
            ))}
          </ul>
        )}
      </section>

      {/* Histórico */}
      <section aria-labelledby="titulo-historico">
        <h2 id="titulo-historico" className="mb-3 text-lg font-semibold">
          Histórico de lecturas
        </h2>

        {/* Filtros en una sola fila, encima de la gráfica */}
        <div className="mb-3 flex flex-wrap items-end gap-x-6 gap-y-3">
          <div
            role="group"
            aria-label="Rango de fechas"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-stone-200/60 p-1"
          >
            {[...PRESETS, { clave: 'personalizado', etiqueta: 'Personalizado' }].map(
              (p) => (
                <button
                  key={p.clave}
                  type="button"
                  aria-pressed={preset === p.clave}
                  onClick={() => setPreset(p.clave)}
                  className={`rounded-md px-3 py-1.5 text-sm font-medium ${preset === p.clave ? 'bg-white shadow-sm' : 'text-stone-700 hover:bg-white/60'}`}
                >
                  {p.etiqueta}
                </button>
              ),
            )}
          </div>
          {preset === 'personalizado' && (
            <div className="flex flex-wrap items-end gap-3">
              <label className="text-sm">
                <span className="mb-1 block font-medium text-stone-700">Desde</span>
                <input
                  type="date"
                  value={personalizado.desde}
                  max={personalizado.hasta}
                  onChange={(e) =>
                    setPersonalizado((p) => ({ ...p, desde: e.target.value }))
                  }
                  className="rounded-lg border border-stone-300 bg-white px-3 py-1.5"
                />
              </label>
              <label className="text-sm">
                <span className="mb-1 block font-medium text-stone-700">Hasta</span>
                <input
                  type="date"
                  value={personalizado.hasta}
                  min={personalizado.desde}
                  onChange={(e) =>
                    setPersonalizado((p) => ({ ...p, hasta: e.target.value }))
                  }
                  className="rounded-lg border border-stone-300 bg-white px-3 py-1.5"
                />
              </label>
            </div>
          )}
          <div
            role="tablist"
            aria-label="Variable"
            className="flex flex-wrap items-center gap-1 rounded-lg bg-stone-200/60 p-1"
          >
            {VARIABLES.map((v) => (
              <button
                key={v.clave}
                role="tab"
                type="button"
                aria-selected={variable === v.clave}
                onClick={() => setVariable(v.clave)}
                className={`rounded-md px-3 py-1.5 text-sm font-medium ${variable === v.clave ? 'bg-white shadow-sm' : 'text-stone-700 hover:bg-white/60'}`}
              >
                {v.corta}
              </button>
            ))}
          </div>
        </div>

        {errorRango && <ErrorBox mensaje={errorRango} />}
        <Card>
          <h3 className="mb-2 font-semibold">
            {info.etiqueta} ({info.unidad})
          </h3>
          {historico.error && (
            <ErrorBox mensaje={historico.error} onReintentar={historico.recargar} />
          )}
          {historico.cargando && !historico.datos && <Spinner />}
          {historico.datos && !errorRango && (
            <div
              className={
                historico.cargando
                  ? 'opacity-60 transition-opacity'
                  : 'transition-opacity'
              }
            >
              <LecturasChart
                lecturas={historico.datos}
                variable={variable}
                etiqueta={info.etiqueta}
                unidad={info.unidad}
                umbral={umbrales.datos?.[variable]}
              />
            </div>
          )}
        </Card>
      </section>
    </>
  );
}
