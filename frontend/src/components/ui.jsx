import { Link } from 'react-router-dom';

export function Logo({ className = '' }) {
  return (
    <span
      className={`inline-flex items-center gap-2 font-semibold tracking-tight ${className}`}
    >
      <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden="true">
        <rect width="32" height="32" rx="8" fill="#15803d" />
        <path
          d="M9 23c0-8 5-13 14-14 0 9-5 14-13 14l-1 2"
          fill="none"
          stroke="#fff"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span>
        IAgro <span className="text-green-700">II</span>
      </span>
    </span>
  );
}

export function Spinner({ texto = 'Cargando…' }) {
  return (
    <div role="status" className="flex items-center gap-3 p-6 text-stone-600">
      <span
        className="h-5 w-5 animate-spin rounded-full border-2 border-green-700 border-t-transparent"
        aria-hidden="true"
      />
      <span>{texto}</span>
    </div>
  );
}

export function ErrorBox({ mensaje, onReintentar }) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
    >
      <span aria-hidden="true">⚠</span>
      <span className="flex-1">{mensaje}</span>
      {onReintentar && (
        <button
          type="button"
          onClick={onReintentar}
          className="rounded-md border border-red-300 bg-white px-3 py-1 font-medium hover:bg-red-100"
        >
          Reintentar
        </button>
      )}
    </div>
  );
}

export function EmptyState({ titulo, children, accion }) {
  return (
    <div className="rounded-xl border border-dashed border-stone-300 bg-white p-8 text-center">
      <p className="text-lg font-semibold">{titulo}</p>
      {children && <p className="mx-auto mt-1 max-w-md text-stone-600">{children}</p>}
      {accion && (
        <Link
          to={accion.to}
          className="mt-4 inline-block rounded-lg bg-green-700 px-4 py-2 font-medium text-white hover:bg-green-800"
        >
          {accion.texto}
        </Link>
      )}
    </div>
  );
}

export function Card({ children, className = '', ...resto }) {
  return (
    <section
      className={`rounded-xl border border-stone-200 bg-white p-5 shadow-sm ${className}`}
      {...resto}
    >
      {children}
    </section>
  );
}

const TONOS = {
  ok: 'bg-green-100 text-green-900',
  aviso: 'bg-amber-100 text-amber-900',
  critico: 'bg-red-100 text-red-900',
  neutro: 'bg-stone-100 text-stone-700',
};

/** Insignia de estado: siempre lleva icono y texto, no solo color. */
export function Badge({ tono = 'neutro', icono, children }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONOS[tono]}`}
    >
      {icono && <span aria-hidden="true">{icono}</span>}
      {children}
    </span>
  );
}

export function PageHeader({ titulo, children }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
      <h1 className="text-2xl font-bold tracking-tight">{titulo}</h1>
      {children}
    </div>
  );
}

export function Campo({ id, etiqueta, error, ...entrada }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-medium text-stone-700">
        {etiqueta}
      </label>
      <input
        id={id}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`w-full rounded-lg border bg-white px-3 py-2 shadow-sm focus:border-green-700 ${error ? 'border-red-500' : 'border-stone-300'}`}
        {...entrada}
      />
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}

export const botonPrimario =
  'inline-flex items-center justify-center rounded-lg bg-green-700 px-4 py-2 font-medium text-white shadow-sm hover:bg-green-800 disabled:cursor-not-allowed disabled:opacity-60';
export const botonSecundario =
  'inline-flex items-center justify-center rounded-lg border border-stone-300 bg-white px-4 py-2 font-medium text-stone-800 shadow-sm hover:bg-stone-100 disabled:cursor-not-allowed disabled:opacity-60';
