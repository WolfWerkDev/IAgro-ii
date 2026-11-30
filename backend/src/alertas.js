import { UMBRALES } from './store.js';

/**
 * Convierte las lecturas fuera de rango en "episodios": lecturas consecutivas fuera de rango
 * de la misma variable y en el mismo sentido (BAJA/ALTA) se agrupan en una sola alerta.
 */
export function calcularAlertas(lecturas, { desde } = {}) {
  const ordenadas = [...lecturas]
    .filter((l) => !desde || new Date(l.fecha) >= desde)
    .sort((a, b) => new Date(a.fecha) - new Date(b.fecha));
  const alertas = [];
  const abiertos = {};

  const cerrar = (variable) => {
    if (abiertos[variable]) {
      alertas.push(abiertos[variable]);
      delete abiertos[variable];
    }
  };

  for (const lectura of ordenadas) {
    for (const [variable, u] of Object.entries(UMBRALES)) {
      const valor = lectura[variable];
      const tipo = valor < u.min ? 'BAJA' : valor > u.max ? 'ALTA' : null;
      const actual = abiertos[variable];
      if (!tipo) {
        cerrar(variable);
        continue;
      }
      if (actual && actual.tipo === tipo) {
        actual.fechaFin = lectura.fecha;
        actual.lecturas += 1;
        const peor =
          tipo === 'BAJA'
            ? Math.min(actual.valorExtremo, valor)
            : Math.max(actual.valorExtremo, valor);
        actual.valorExtremo = peor;
      } else {
        cerrar(variable);
        abiertos[variable] = {
          id: `${variable}-${new Date(lectura.fecha).getTime()}`,
          variable,
          nombre: u.nombre,
          tipo,
          fechaInicio: lectura.fecha,
          fechaFin: lectura.fecha,
          valorExtremo: valor,
          lecturas: 1,
          vigente: false,
        };
      }
    }
  }
  Object.keys(abiertos).forEach(cerrar);

  const ultima = ordenadas.at(-1)?.fecha;
  return alertas
    .map((a) => {
      const u = UMBRALES[a.variable];
      const exceso = a.tipo === 'BAJA' ? u.min - a.valorExtremo : a.valorExtremo - u.max;
      const ancho = u.max - u.min;
      return {
        ...a,
        vigente: a.fechaFin === ultima,
        severidad: exceso / ancho > 0.1 ? 'ALTA' : 'MEDIA',
        mensaje: `${u.nombre} ${a.tipo === 'BAJA' ? 'por debajo' : 'por encima'} del rango (${u.min}–${u.max} ${u.unidad}): ${a.valorExtremo} ${u.unidad}`,
      };
    })
    .sort((a, b) => new Date(b.fechaFin) - new Date(a.fechaFin));
}
