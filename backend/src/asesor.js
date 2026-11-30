import { UMBRALES } from './store.js';

const AVISO =
  'Esta es una orientación basada en tus lecturas; para decisiones de alto impacto consulta a un especialista.';

const formatoFecha = (iso) =>
  new Date(iso).toLocaleString('es-CO', {
    timeZone: 'America/Bogota',
    dateStyle: 'medium',
    timeStyle: 'short',
  });

/**
 * Asistente de demostración basado en reglas. En producción, esta función construye el
 * contexto (finca, cultivos, lecturas recientes) y lo envía al modelo de IA; aquí responde
 * con reglas para que la aplicación funcione sin claves externas.
 */
export function responderConsulta({ finca, cultivos, ultima, alertasVigentes, mensaje }) {
  const texto = mensaje.toLowerCase();
  const cultivosTxt = cultivos.length
    ? cultivos.map((c) => c.nombre).join(', ')
    : 'sin cultivos registrados';
  const partes = [];

  if (!ultima) {
    return `Aún no hay lecturas de ${finca.nombre}. Vincula un dispositivo Agrolink para poder asesorarte con datos reales. ${AVISO}`;
  }

  partes.push(
    `Según la última lectura de ${finca.nombre} (${formatoFecha(ultima.fecha)}): temperatura ${ultima.temperatura} °C, ` +
      `humedad del suelo ${ultima.humedadSuelo} %, humedad del aire ${ultima.humedadAire} %. Cultivos: ${cultivosTxt}.`,
  );

  const u = UMBRALES;
  let respondido = false;

  if (/(rieg|regar|agua|humedad)/.test(texto)) {
    respondido = true;
    if (ultima.humedadSuelo < u.humedadSuelo.min + 10) {
      partes.push(
        `La humedad del suelo está baja (${ultima.humedadSuelo} %): conviene programar un riego pronto, preferiblemente en la mañana o al caer la tarde.`,
      );
    } else if (ultima.humedadSuelo > u.humedadSuelo.max - 10) {
      partes.push(
        `El suelo tiene humedad alta (${ultima.humedadSuelo} %): evita regar por ahora para prevenir encharcamiento y hongos.`,
      );
    } else {
      partes.push(
        `La humedad del suelo está en un rango adecuado (${ultima.humedadSuelo} %): no es necesario regar todavía.`,
      );
    }
  }

  if (/(temperatura|calor|frio|frío|helada)/.test(texto)) {
    respondido = true;
    if (ultima.temperatura < u.temperatura.min) {
      partes.push(
        `La temperatura (${ultima.temperatura} °C) está por debajo del rango recomendado: hay riesgo de daño por frío; considera cubrir los cultivos sensibles.`,
      );
    } else if (ultima.temperatura > u.temperatura.max) {
      partes.push(
        `La temperatura (${ultima.temperatura} °C) está alta: considera sombra o riego ligero para reducir el estrés térmico.`,
      );
    } else {
      partes.push(
        `La temperatura (${ultima.temperatura} °C) está dentro del rango recomendado.`,
      );
    }
  }

  if (/(plaga|enfermedad|hongo|moho)/.test(texto)) {
    respondido = true;
    partes.push(
      ultima.humedadAire > 80
        ? `La humedad del aire es alta (${ultima.humedadAire} %), lo que favorece hongos: revisa el follaje y mejora la ventilación.`
        : `La humedad del aire (${ultima.humedadAire} %) no indica un riesgo elevado de hongos, pero mantén la inspección periódica.`,
    );
  }

  if (/(fertiliz|abono|nutri)/.test(texto)) {
    respondido = true;
    partes.push(
      `Para fertilizar ${cultivos[0]?.nombre ?? 'tu cultivo'} se recomienda aplicar con suelo húmedo pero no saturado (hoy: ${ultima.humedadSuelo} %). Ajusta la dosis con un análisis de suelo.`,
    );
  }

  if (!respondido) {
    partes.push(
      alertasVigentes.length
        ? `Tienes ${alertasVigentes.length} alerta(s) vigente(s): ${alertasVigentes.map((a) => a.mensaje).join('; ')}.`
        : 'Todas las variables están dentro de sus rangos recomendados. Puedes preguntarme por riego, temperatura, plagas o fertilización.',
    );
  }

  partes.push(AVISO);
  return partes.join(' ');
}
