import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { listarFincas } from '../api/services.js';
import { useFetch } from '../hooks/useFetch.js';

const CLAVE_FINCA = 'iagro.fincaActual';

export const FincaContext = createContext(null);

/**
 * Comparte la lista de fincas y la finca seleccionada con todas las páginas
 * (el selector del encabezado cambia lo que muestran Panel, Alertas y Asistente).
 */
export function FincaProvider({ children }) {
  const { datos, error, cargando, recargar } = useFetch(
    (signal) => listarFincas(signal),
    [],
  );
  const fincas = useMemo(() => datos ?? [], [datos]);
  const [fincaId, setFincaId] = useState(
    () => Number(localStorage.getItem(CLAVE_FINCA)) || null,
  );

  // Si la finca guardada ya no existe (p. ej. se eliminó), se elige la primera disponible.
  const fincaActual = useMemo(
    () => fincas.find((f) => f.id === fincaId) ?? fincas[0] ?? null,
    [fincas, fincaId],
  );

  useEffect(() => {
    if (fincaActual) localStorage.setItem(CLAVE_FINCA, String(fincaActual.id));
  }, [fincaActual]);

  const seleccionar = useCallback((id) => setFincaId(Number(id)), []);

  const valor = useMemo(
    () => ({ fincas, fincaActual, seleccionar, cargando, error, recargar }),
    [fincas, fincaActual, seleccionar, cargando, error, recargar],
  );
  return <FincaContext.Provider value={valor}>{children}</FincaContext.Provider>;
}

export function useFinca() {
  const contexto = useContext(FincaContext);
  if (!contexto) throw new Error('useFinca debe usarse dentro de <FincaProvider>');
  return contexto;
}
