const ZONA = 'America/Bogota';

const comoFecha = (valor) => (valor instanceof Date ? valor : new Date(valor));

export const fmtFechaHora = (valor) =>
  comoFecha(valor).toLocaleString('es-CO', {
    timeZone: ZONA,
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

export const fmtHora = (valor) =>
  comoFecha(valor).toLocaleTimeString('es-CO', {
    timeZone: ZONA,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });

export const fmtDia = (valor) =>
  comoFecha(valor).toLocaleDateString('es-CO', {
    timeZone: ZONA,
    day: '2-digit',
    month: 'short',
  });

export const fmtFechaLarga = (valor) =>
  comoFecha(valor).toLocaleDateString('es-CO', {
    timeZone: ZONA,
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

export const fmtNumero = (n, decimales = 1) =>
  Number(n).toLocaleString('es-CO', {
    minimumFractionDigits: decimales,
    maximumFractionDigits: decimales,
  });

/** Fecha de hoy en Colombia como AAAA-MM-DD (valor de <input type="date">). */
export const hoyISO = (desplazamientoDias = 0) =>
  new Date(Date.now() + desplazamientoDias * 86400000).toLocaleDateString('en-CA', {
    timeZone: ZONA,
  });
