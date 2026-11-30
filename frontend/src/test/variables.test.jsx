import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import MetricCard from '../components/MetricCard.jsx';
import {
  calcularRango,
  estadoDeValor,
  validarRangoPersonalizado,
} from '../lib/variables.js';

const umbral = { min: 10, max: 32 };

describe('estadoDeValor', () => {
  it('clasifica el valor frente al umbral', () => {
    expect(estadoDeValor(8, umbral)).toBe('BAJO');
    expect(estadoDeValor(20, umbral)).toBe('NORMAL');
    expect(estadoDeValor(35, umbral)).toBe('ALTO');
    expect(estadoDeValor(10, umbral)).toBe('NORMAL');
  });
});

describe('rangos de fechas', () => {
  it('el preset de 3 días abarca 72 horas', () => {
    const { desde, hasta } = calcularRango('3d');
    expect(new Date(hasta) - new Date(desde)).toBe(72 * 3600000);
  });
  it('valida el rango personalizado', () => {
    expect(
      validarRangoPersonalizado({ desde: '2026-11-10', hasta: '2026-11-01' }),
    ).toMatch(/no puede ser posterior/);
    expect(
      validarRangoPersonalizado({ desde: '2026-01-01', hasta: '2026-06-01' }),
    ).toMatch(/31 días/);
    expect(
      validarRangoPersonalizado({ desde: '2026-11-01', hasta: '2026-11-07' }),
    ).toBeNull();
  });
});

describe('<MetricCard />', () => {
  it('muestra el estado con texto (no solo color) cuando el valor está fuera de rango', () => {
    render(<MetricCard etiqueta="Temperatura" valor={8.3} unidad="°C" umbral={umbral} />);
    expect(screen.getByText('Por debajo del rango')).toBeInTheDocument();
    expect(screen.getByText(/Rango: 10–32/)).toBeInTheDocument();
  });
  it('muestra "En rango" cuando el valor es normal', () => {
    render(<MetricCard etiqueta="Temperatura" valor={21} unidad="°C" umbral={umbral} />);
    expect(screen.getByText('En rango')).toBeInTheDocument();
  });
});
