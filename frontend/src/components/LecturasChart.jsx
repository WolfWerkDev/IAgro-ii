import { useEffect, useMemo, useRef, useState } from 'react';
import { fmtFechaHora, fmtNumero } from '../lib/format.js';
import { botonSecundario } from './ui.jsx';

const M = { t: 14, r: 16, b: 32, l: 46 };
const COLOR_LINEA = '#257de0';

/** Paso "bonito" (1, 2, 5 × 10^k) para las marcas del eje Y. */
function pasoBonito(rango, marcas) {
  const bruto = rango / marcas;
  const potencia = 10 ** Math.floor(Math.log10(bruto));
  const f = bruto / potencia;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * potencia;
}

const etiquetaX = (t, largo) =>
  new Date(t).toLocaleString('es-CO', {
    timeZone: 'America/Bogota',
    ...(largo
      ? { day: '2-digit', month: 'short' }
      : { hour: '2-digit', minute: '2-digit', hour12: false }),
  });

/**
 * Gráfica de línea de una variable con la banda del rango recomendado.
 * Una sola variable por gráfica (un solo eje Y); la variable se elige con las pestañas del panel.
 * Interacción: cursor/teclado muestran el valor exacto; el botón "Ver tabla" ofrece los mismos datos en texto.
 */
export default function LecturasChart(props) {
  // Se mide el ancho real del contenedor para dibujar el SVG a tamaño 1:1 (texto legible también en móvil).
  const contenedor = useRef(null);
  const [ancho, setAncho] = useState(760);
  useEffect(() => {
    const el = contenedor.current;
    if (!el || typeof ResizeObserver === 'undefined') return undefined;
    const observador = new ResizeObserver(([entrada]) =>
      setAncho(Math.max(280, Math.round(entrada.contentRect.width))),
    );
    observador.observe(el);
    return () => observador.disconnect();
  }, []);
  return (
    <div ref={contenedor}>
      <Grafica {...props} W={ancho} />
    </div>
  );
}

function Grafica({ lecturas, variable, etiqueta, unidad, umbral, W }) {
  const H = W < 520 ? 240 : 300;
  const [activo, setActivo] = useState(null);
  const [verTabla, setVerTabla] = useState(false);
  const svgRef = useRef(null);

  const modelo = useMemo(() => {
    if (!lecturas.length) return null;
    const tiempos = lecturas.map((l) => new Date(l.fecha).getTime());
    const valores = lecturas.map((l) => l[variable]);
    const t0 = tiempos[0];
    const t1 = tiempos.at(-1);
    const vMin = Math.min(...valores);
    const vMax = Math.max(...valores);
    const amplitud = Math.max(vMax - vMin, 1);
    // El umbral solo se incluye en el eje si está cerca de los datos; así la línea no se aplasta.
    const dominio = [vMin, vMax];
    if (umbral) {
      if (umbral.min >= vMin - amplitud) dominio.push(umbral.min);
      if (umbral.max <= vMax + amplitud) dominio.push(umbral.max);
    }
    const paso = pasoBonito(Math.max(...dominio) - Math.min(...dominio) || 1, 4);
    const yMin = Math.floor((Math.min(...dominio) - paso * 0.3) / paso) * paso;
    const yMax = Math.ceil((Math.max(...dominio) + paso * 0.3) / paso) * paso;
    const x = (t) => M.l + ((t - t0) / (t1 - t0 || 1)) * (W - M.l - M.r);
    const y = (v) => H - M.b - ((v - yMin) / (yMax - yMin)) * (H - M.t - M.b);
    const marcasY = [];
    for (let v = yMin; v <= yMax + 1e-9; v += paso) marcasY.push(Number(v.toFixed(6)));
    const nMarcas = W < 520 ? 3 : 5;
    const marcasX = Array.from(
      { length: nMarcas },
      (_, i) => t0 + ((t1 - t0) * i) / (nMarcas - 1),
    );
    const puntos = lecturas.map((l, i) => ({
      px: x(tiempos[i]),
      py: y(valores[i]),
      valor: valores[i],
      fecha: l.fecha,
    }));
    const ruta = puntos
      .map((p, i) => `${i ? 'L' : 'M'}${p.px.toFixed(1)},${p.py.toFixed(1)}`)
      .join(' ');
    const suma = valores.reduce((a, b) => a + b, 0);
    return {
      puntos,
      ruta,
      marcasX,
      marcasY,
      x,
      y,
      yMin,
      yMax,
      largo: t1 - t0 > 36 * 3600000,
      min: Math.min(...valores),
      max: Math.max(...valores),
      prom: suma / valores.length,
    };
  }, [lecturas, variable, umbral, W, H]);

  if (!modelo) {
    return (
      <p className="rounded-lg bg-stone-50 p-6 text-center text-stone-600">
        No hay lecturas en el rango seleccionado.
      </p>
    );
  }

  const { puntos, ruta, marcasX, marcasY, x, y, yMin, yMax } = modelo;
  const banda =
    umbral && umbral.max > yMin && umbral.min < yMax
      ? { min: Math.max(umbral.min, yMin), max: Math.min(umbral.max, yMax) }
      : null;

  const indiceCercano = (clienteX) => {
    const caja = svgRef.current.getBoundingClientRect();
    const px = ((clienteX - caja.left) / caja.width) * W;
    let mejor = 0;
    let dist = Infinity;
    puntos.forEach((p, i) => {
      const d = Math.abs(p.px - px);
      if (d < dist) {
        dist = d;
        mejor = i;
      }
    });
    return mejor;
  };

  const alTeclear = (e) => {
    if (e.key === 'ArrowLeft') setActivo((a) => Math.max(0, (a ?? puntos.length) - 1));
    else if (e.key === 'ArrowRight')
      setActivo((a) => Math.min(puntos.length - 1, (a ?? -1) + 1));
    else if (e.key === 'Escape') setActivo(null);
    else return;
    e.preventDefault();
  };

  const p = activo != null ? puntos[activo] : null;
  const anchoTip = 150;
  const tipX = p ? (p.px > W / 2 ? p.px - anchoTip - 10 : p.px + 10) : 0;
  const tipY = p ? Math.min(Math.max(p.py - 26, M.t), H - M.b - 46) : 0;

  return (
    <div>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        className="h-auto w-full touch-pan-y select-none"
        role="img"
        tabIndex={0}
        aria-label={`Gráfica de ${etiqueta.toLowerCase()}. Usa las flechas izquierda y derecha para leer cada medición.`}
        onPointerMove={(e) => setActivo(indiceCercano(e.clientX))}
        onPointerLeave={() => setActivo(null)}
        onKeyDown={alTeclear}
        onFocus={() => setActivo((a) => a ?? puntos.length - 1)}
        onBlur={() => setActivo(null)}
      >
        {/* Banda del rango recomendado (recortada al dominio visible) */}
        {banda && (
          <rect
            x={M.l}
            y={y(banda.max)}
            width={W - M.l - M.r}
            height={y(banda.min) - y(banda.max)}
            fill="#dcfce7"
            opacity="0.7"
          />
        )}

        {/* Cuadrícula y eje Y */}
        {marcasY.map((v) => (
          <g key={v}>
            <line
              x1={M.l}
              x2={W - M.r}
              y1={y(v)}
              y2={y(v)}
              stroke="#e7e5e4"
              strokeWidth="1"
            />
            <text x={M.l - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#57534e">
              {fmtNumero(v, v % 1 ? 1 : 0)}
            </text>
          </g>
        ))}
        <text
          x={12}
          y={H / 2}
          fontSize="11"
          fill="#57534e"
          transform={`rotate(-90 12 ${H / 2})`}
          textAnchor="middle"
        >
          {unidad}
        </text>

        {/* Eje X */}
        {marcasX.map((t, i) => (
          <text
            key={t}
            x={x(t)}
            y={H - 10}
            textAnchor={i === 0 ? 'start' : i === marcasX.length - 1 ? 'end' : 'middle'}
            fontSize="11"
            fill="#57534e"
          >
            {etiquetaX(t, modelo.largo)}
          </text>
        ))}

        {/* Serie */}
        <path
          d={ruta}
          fill="none"
          stroke={COLOR_LINEA}
          strokeWidth="2"
          strokeLinejoin="round"
          strokeLinecap="round"
        />

        {/* Cruz y tooltip */}
        {p && (
          <g pointerEvents="none">
            <line
              x1={p.px}
              x2={p.px}
              y1={M.t}
              y2={H - M.b}
              stroke="#78716c"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <circle
              cx={p.px}
              cy={p.py}
              r="5"
              fill={COLOR_LINEA}
              stroke="#fff"
              strokeWidth="2"
            />
            <g transform={`translate(${tipX},${tipY})`}>
              <rect width={anchoTip} height="44" rx="8" fill="#fff" stroke="#d6d3d1" />
              <text x="10" y="20" fontSize="14" fontWeight="700" fill="#1c1917">
                {fmtNumero(p.valor)} {unidad}
              </text>
              <text x="10" y="36" fontSize="11" fill="#57534e">
                {fmtFechaHora(p.fecha)}
              </text>
            </g>
          </g>
        )}
        {/* Área de interacción amplia */}
        <rect
          x={M.l}
          y={M.t}
          width={W - M.l - M.r}
          height={H - M.t - M.b}
          fill="transparent"
        />
      </svg>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-3 text-sm text-stone-600">
        <p className="flex flex-wrap items-center gap-x-4 gap-y-1">
          {umbral && (
            <span className="inline-flex items-center gap-1.5">
              <span
                className="inline-block h-3 w-4 rounded-sm bg-green-100 ring-1 ring-green-300"
                aria-hidden="true"
              />
              Rango recomendado {umbral.min}–{umbral.max} {unidad}
            </span>
          )}
          <span>
            Mín <strong className="text-stone-900">{fmtNumero(modelo.min)}</strong> · Prom{' '}
            <strong className="text-stone-900">{fmtNumero(modelo.prom)}</strong> · Máx{' '}
            <strong className="text-stone-900">{fmtNumero(modelo.max)}</strong> {unidad} ·{' '}
            {puntos.length} mediciones
          </span>
        </p>
        <button
          type="button"
          className={`${botonSecundario} !px-3 !py-1 text-sm`}
          aria-expanded={verTabla}
          onClick={() => setVerTabla((v) => !v)}
        >
          {verTabla ? 'Ocultar tabla' : 'Ver tabla'}
        </button>
      </div>

      {verTabla && (
        <div className="mt-3 max-h-64 overflow-auto rounded-lg border border-stone-200">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Mediciones de {etiqueta}</caption>
            <thead className="sticky top-0 bg-stone-100">
              <tr>
                <th scope="col" className="px-3 py-2">
                  Fecha y hora
                </th>
                <th scope="col" className="px-3 py-2 text-right">
                  {etiqueta} ({unidad})
                </th>
              </tr>
            </thead>
            <tbody>
              {[...puntos].reverse().map((fila) => (
                <tr key={fila.fecha} className="border-t border-stone-100">
                  <td className="px-3 py-1.5">{fmtFechaHora(fila.fecha)}</td>
                  <td className="px-3 py-1.5 text-right tabular-nums">
                    {fmtNumero(fila.valor)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
