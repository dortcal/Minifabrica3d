// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Lo que recibe cada dibujo del catálogo: los pinceles y un par de ayudas. Medidas y límites, en motor/dibujos.ts. */
import type { CrossSection } from 'manifold-3d';
import type { Kit } from '../kit';
import { pinceles, type Pinceles } from '../trazos';
import type { Vec2 } from '../tipos';

export interface Mesa extends Pinceles {
  kit: Kit;
  /** Estrella con una punta hacia arriba. */
  estrella: (x: number, y: number, r: number, interior?: number) => CrossSection;
  /** Junta de separación: `arriba` queda por delante de `detras`, con `hueco` unidades de aire. */
  delante: (arriba: CrossSection, detras: CrossSection, hueco?: number) => CrossSection;
  /** Vacía la figura y deja solo un borde de grosor `g`. */
  borde: (p: CrossSection, g: number) => CrossSection;
}
export type Dibujo = (m: Mesa) => CrossSection;

/** Punto a `r` del centro, en el ángulo `grados`. */
export const polar = (r: number, grados: number): Vec2 => [r * Math.cos((grados * Math.PI) / 180), r * Math.sin((grados * Math.PI) / 180)];
export const veces = <T>(n: number, f: (i: number) => T): T[] => Array.from({ length: n }, (_, i) => f(i));

/** Espiral desde el borde hacia el centro, para conchas y piruletas. */
export const espiral = (x: number, y: number, r0: number, r1: number, vueltas: number, inicio = 0): Vec2[] =>
  veces(Math.round(vueltas * 14) + 1, (i) => {
    const u = i / Math.round(vueltas * 14);
    const [a, b] = polar(r0 + (r1 - r0) * u, inicio + 360 * vueltas * u);
    return [x + a, y + b];
  });

export function mesa(kit: Kit): Mesa {
  const crece = (p: CrossSection, d: number) => p.offset(d, 'Round', 2, 48);
  return {
    ...pinceles(kit), kit,
    estrella: (x, y, r, interior = 0.5) => kit.perfilEstrella(5, interior, r).translate([x, y]),
    delante: (arriba, detras, hueco = 6) => detras.subtract(crece(arriba, hueco)).add(arriba),
    borde: (p, g) => p.subtract(crece(p, -g)),
  };
}
