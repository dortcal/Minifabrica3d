// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Figuras geométricas: medidas exactas, sin soportes, embudos y corte de color. */
import { beforeAll, describe, expect, it } from 'vitest';
import type { ManifoldToplevel } from 'manifold-3d';
import { CUERPOS_GEOMETRICOS } from '../src/motor/figuras';
import { fuenteCargada } from '../src/motor/fuentes';
import type { Kit } from '../src/motor/kit';
import { conArena } from '../src/motor/memoria';
import { procesar } from '../src/motor/procesar';
import { figura, type ParamsFigura } from '../src/plantillas/figura';
import { aplicarCambio, normalizarParametros } from '../src/plantillas/tipos';
import { entorno, zonasSinApoyo } from './entorno';

let wasm: ManifoldToplevel;
let kit: Kit;
beforeAll(async () => { ({ wasm, kit } = await entorno()); });
const bloqueos = (p: Partial<ParamsFigura>) => {
  const r = procesar(wasm, figura, p);
  expect(r.informe.piezas).toBe(1);
  return r.informe.avisos.filter((a) => a.gravedad === 'bloqueo');
};
const sinApoyo = (p: Partial<ParamsFigura>) => conArena(() =>
  zonasSinApoyo(figura.build(normalizarParametros(figura, p), { kit, fuente: fuenteCargada }).solido, 1.4));
const sola = { pisos: '1', cara: false, giro: 0 } as const;

describe('figura', () => {
  it.each(CUERPOS_GEOMETRICOS)('%s: mide lo pedido y se imprime sin soportes', (forma1) => {
    for (const [ancho1, alto1] of [[40, 40], [12, 60], [80, 8]]) {
      const p = { ...sola, forma1, ancho1, alto1 };
      expect(bloqueos(p)).toEqual([]);
      const { x, z } = procesar(wasm, figura, p).informe.dimensiones;
      expect(z).toBeCloseTo(alto1, 1);
      if (forma1 !== 'estrella') expect(x).toBeCloseTo(ancho1, 0);
      expect(sinApoyo(p), `${ancho1}×${alto1}`).toEqual([]);
    }
  });

  it('un cubo de 40 mm tiene el volumen de un cubo de 40 mm', () => {
    const { volumenMm3 } = procesar(wasm, figura, { ...sola, forma1: 'cubo', ancho1: 40, alto1: 40 }).informe;
    expect(volumenMm3 / 64000).toBeCloseTo(1, 2);
  });

  it.each(CUERPOS_GEOMETRICOS)('%s: cualquier figura encima, más ancha o más estrecha, se sostiene', (forma1) => {
    for (const forma2 of CUERPOS_GEOMETRICOS) {
      for (const [ancho1, ancho2] of [[24, 50], [50, 24]]) {
        const p: Partial<ParamsFigura> = { pisos: '2', forma1, forma2, ancho1, ancho2, alto1: 30, alto2: 30, cara: false };
        expect(bloqueos(p), `${forma1} + ${forma2}`).toEqual([]);
        expect(sinApoyo(p), `${forma1} ${ancho1} + ${forma2} ${ancho2}`).toEqual([]);
      }
    }
  });

  it.each(['cohete', 'nieve', 'casa', 'arbol', 'faro', 'seta', 'torre', 'castillo', 'tarta', 'lapiz', 'huevo', 'ovni', 'joya', 'tornillo'] as const)('idea %s: lista para imprimir, con y sin cara', (modelo) => {
    const p = aplicarCambio(figura, figura.valoresIniciales, 'modelo', modelo);
    for (const cara of [false, true]) {
      expect(bloqueos({ ...p, cara })).toEqual([]);
      expect(sinApoyo({ ...p, cara }), `cara ${cara}`).toEqual([]);
    }
  });

  it('retorcer se limita solo en las figuras bajas, y lo dice', () => {
    const p: Partial<ParamsFigura> = { ...sola, forma1: 'cubo', ancho1: 60, alto1: 20, giro: 90 };
    expect(procesar(wasm, figura, p).informe.avisos.map((a) => a.codigo)).toContain('GIRO_LIMITADO');
    expect(sinApoyo(p)).toEqual([]);
  });

  it('a dos colores, sin cara hay un solo cambio de filamento; con cara, se pintan los ojos y la boca', () => {
    const p = aplicarCambio(figura, figura.valoresIniciales, 'modelo', 'casa');
    expect(procesar(wasm, figura, p, undefined, { dosColores: true }).informe.dosColores?.alturaCambio).toBeCloseTo(30, 1);
    const r = procesar(wasm, figura, { ...p, cara: true }, undefined, { dosColores: true }).informe;
    expect(r.dosColores).toBeTruthy();
    expect(r.dosColores!.alturaCambio ?? null).toBeNull();
  });
});
