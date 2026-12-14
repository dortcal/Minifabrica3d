import { describe, expect, it } from 'vitest';
import { aplanarTrazado, areaConSigno, normalizarOrientacion } from '../src/motor/geometria2d';
import type { Contorno } from '../src/motor/tipos';

const cuadrado = (l: number, horario = false): Contorno => {
  const p: Contorno = [[-l, -l], [l, -l], [l, l], [-l, l]];
  return horario ? p.reverse() : p;
};

describe('geometría 2D', () => {
  it('calcula el área con signo', () => {
    expect(areaConSigno(cuadrado(1))).toBeCloseTo(4);
    expect(areaConSigno(cuadrado(1, true))).toBeCloseTo(-4);
  });

  it('orienta exterior antihorario y hueco horario sin importar la entrada', () => {
    for (const [ext, hue] of [[false, false], [true, true], [true, false], [false, true]]) {
      const [a, b] = normalizarOrientacion([cuadrado(10, ext), cuadrado(5, hue)]);
      expect(areaConSigno(a)).toBeGreaterThan(0);
      expect(areaConSigno(b)).toBeLessThan(0);
    }
  });

  it('una isla dentro de un hueco vuelve a ser relleno (profundidad 2)', () => {
    const r = normalizarOrientacion([cuadrado(10), cuadrado(6), cuadrado(2)]);
    expect(r.map((c) => Math.sign(areaConSigno(c)))).toEqual([1, -1, 1]);
  });

  it('aplana curvas e invierte el eje y', () => {
    const c = aplanarTrazado([
      { type: 'M', x: 0, y: 0 }, { type: 'L', x: 10, y: 0 },
      { type: 'Q', x1: 10, y1: 10, x: 0, y: 10 }, { type: 'Z' },
    ]);
    expect(c).toHaveLength(1);
    expect(c[0].length).toBeGreaterThan(5);
    expect(Math.max(...c[0].map((p) => p[1]))).toBeLessThanOrEqual(0);
  });
});
