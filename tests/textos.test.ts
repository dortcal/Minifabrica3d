import { describe, expect, it } from 'vitest';
import { comparaMoneda, comparaTamano, textoImanDisco } from '../src/app/editor/textos';

describe('textos del imán', () => {
  it('dice la medida exacta del imán', () => {
    expect(textoImanDisco(25, 3)).toBe('Necesitas un imán redondo de neodimio de 25 mm de ancho y 3 mm de grueso.');
    expect(textoImanDisco(12, 3)).toBe('Necesitas un imán redondo de neodimio de 12 mm de ancho y 3 mm de grueso.');
  });

  it('compara con la moneda correcta: 25 mm es algo menos que 2 € (25,75), no un euro (23,25)', () => {
    expect(comparaMoneda(25)).toBe('Es un poco más pequeño que una moneda de 2 euros.');
    expect(comparaMoneda(23.25)).toBe('Mide casi lo mismo que una moneda de 1 euro.');
    expect(comparaMoneda(20)).toBe('Es un poco más pequeño que una moneda de 5 céntimos.');
    expect(comparaTamano(23)).toBe('más o menos como una moneda de 1 euro');
    expect(comparaTamano(26)).toBe('más o menos como una moneda de 2 euros');
    expect(comparaMoneda(10)).toBeNull(); // ninguna moneda se parece: mejor no decir nada
  });
});
