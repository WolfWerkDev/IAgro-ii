/** Variables que mide el dispositivo Agrolink. */
export const VARIABLES = [
  { clave: 'temperatura', etiqueta: 'Temperatura', corta: 'Temperatura', unidad: '°C' },
  { clave: 'humedadSuelo', etiqueta: 'Humedad del suelo', corta: 'Suelo', unidad: '%' },
  { clave: 'humedadAire', etiqueta: 'Humedad del aire', corta: 'Aire', unidad: '%' },
];

/** Compara un valor con su umbral: 'BAJO', 'ALTO' o 'NORMAL'. */
export function estadoDeValor(valor, umbral) {
  if (!umbral || valor == null) return 'NORMAL';
  if (valor < umbral.min) return 'BAJO';
  if (valor > umbral.max) return 'ALTO';
  return 'NORMAL';
}

/** Rangos de tiempo del panel. Se calculan al momento de consultar para que el refresco avance la ventana. */
export const PRESETS = [
  { clave: '24h', etiqueta: 'Últimas 24 h', horas: 24 },
  { clave: '3d', etiqueta: '3 días', horas: 72 },
  { clave: '7d', etiqueta: '7 días', horas: 168 },
];

export function calcularRango(preset, personalizado) {
  if (preset === 'personalizado') {
    return {
      desde: new Date(`${personalizado.desde}T00:00:00-05:00`).toISOString(),
      hasta: new Date(`${personalizado.hasta}T23:59:59-05:00`).toISOString(),
    };
  }
  const horas = PRESETS.find((p) => p.clave === preset)?.horas ?? 24;
  const hasta = new Date();
  return {
    desde: new Date(hasta.getTime() - horas * 3600000).toISOString(),
    hasta: hasta.toISOString(),
  };
}

/** Valida el rango personalizado y devuelve un mensaje de error o null. */
export function validarRangoPersonalizado({ desde, hasta }) {
  if (!desde || !hasta) return 'Selecciona las dos fechas';
  const d = new Date(`${desde}T00:00:00-05:00`);
  const h = new Date(`${hasta}T23:59:59-05:00`);
  if (d > h) return 'La fecha inicial no puede ser posterior a la final';
  if (h - d > 31 * 86400000) return 'El rango máximo es de 31 días';
  return null;
}
