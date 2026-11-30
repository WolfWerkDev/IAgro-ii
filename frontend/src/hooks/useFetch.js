import axios from 'axios';
import { useCallback, useEffect, useRef, useState } from 'react';
import { mensajeDeError } from '../api/client.js';

/**
 * Hook genérico para consultar la API.
 *  - useState guarda datos, error y estado de carga.
 *  - useEffect lanza la petición cuando cambian las dependencias y cancela la
 *    anterior (AbortController).
 *  - `intervalo` activa el refresco periódico en segundo plano ("tiempo casi real"
 *    mediante polling).
 *  - Al recargar conserva los datos previos para que la interfaz no parpadee.
 */
export function useFetch(
  consulta,
  dependencias = [],
  { intervalo = 0, habilitado = true } = {},
) {
  const [datos, setDatos] = useState(null);
  const [error, setError] = useState(null);
  const [cargando, setCargando] = useState(habilitado);
  const [actualizadoEn, setActualizadoEn] = useState(null);
  const [version, setVersion] = useState(0);
  const consultaRef = useRef(consulta);

  useEffect(() => {
    consultaRef.current = consulta;
  });

  useEffect(() => {
    if (!habilitado) {
      setCargando(false);
      return undefined;
    }
    const controlador = new AbortController();
    let activo = true;

    const cargar = async (enSegundoPlano) => {
      if (!enSegundoPlano) setCargando(true);
      try {
        const resultado = await consultaRef.current(controlador.signal);
        if (!activo) return;
        setDatos(resultado);
        setError(null);
        setActualizadoEn(new Date());
      } catch (e) {
        if (!activo || axios.isCancel(e)) return;
        setError(mensajeDeError(e));
      } finally {
        if (activo && !enSegundoPlano) setCargando(false);
      }
    };

    cargar(false);
    const temporizador = intervalo ? setInterval(() => cargar(true), intervalo) : null;
    return () => {
      activo = false;
      controlador.abort();
      if (temporizador) clearInterval(temporizador);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...dependencias, habilitado, intervalo, version]);

  const recargar = useCallback(() => setVersion((v) => v + 1), []);

  return { datos, error, cargando, actualizadoEn, recargar };
}
