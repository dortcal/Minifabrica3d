// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Contornos 2D de las formas y los iconos para dibujar las tarjetas de la interfaz.
 * Salen del MISMO kit que construye las piezas: lo que el alumno elige es lo que se fabrica.
 */
import type { CrossSection, ManifoldToplevel } from 'manifold-3d';
import { FORMAS, ICONOS, type Forma, type Icono } from './formas';
import { conArena } from './memoria';
import { prepararKit } from './procesar';

/** Lista de contornos cerrados [x, y] en mm, con y hacia arriba. */
export type Poligonos = [number, number][][];

export interface Miniaturas {
  formas: Record<Forma, Poligonos>;
  iconos: Record<Icono, Poligonos>;
}

const aPoligonos = (cs: CrossSection): Poligonos =>
  cs.simplify(0.15).toPolygons().map((p) => p.map(([x, y]) => [Math.round(x * 100) / 100, Math.round(y * 100) / 100] as [number, number]));

export function miniaturas(wasm: ManifoldToplevel): Miniaturas {
  const kit = prepararKit(wasm);
  return conArena(() => ({
    formas: Object.fromEntries(FORMAS.map((f) => [f, aPoligonos(kit.perfilForma(f))])) as Record<Forma, Poligonos>,
    iconos: Object.fromEntries(ICONOS.map((i) => [i, aPoligonos(kit.icono(i, 100))])) as Record<Icono, Poligonos>,
  }));
}
