// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Conversión de perfiles 2D de Manifold a contornos simples para dibujarlos en la interfaz (SVG). */
import type { CrossSection } from 'manifold-3d';

/** Lista de contornos cerrados [x, y] en mm, con y hacia arriba. */
export type Poligonos = [number, number][][];

export const aPoligonos = (cs: CrossSection): Poligonos =>
  cs.simplify(0.15).toPolygons().map((p) => p.map(([x, y]) => [Math.round(x * 100) / 100, Math.round(y * 100) / 100] as [number, number]));
