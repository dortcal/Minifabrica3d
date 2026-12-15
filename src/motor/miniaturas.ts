// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Contornos 2D de las formas y los iconos para dibujar las tarjetas de la interfaz.
 * Salen del MISMO kit que construye las piezas: lo que el alumno elige es lo que se fabrica.
 */
import type { ManifoldToplevel } from 'manifold-3d';
import { FORMAS, ICONOS, type Forma, type Icono } from './formas';
import { conArena } from './memoria';
import { prepararKit } from './procesar';

import { aPoligonos, type Poligonos } from './poligonos';

export type { Poligonos };

export interface Miniaturas {
  formas: Record<Forma, Poligonos>;
  iconos: Record<Icono, Poligonos>;
}


export function miniaturas(wasm: ManifoldToplevel): Miniaturas {
  const kit = prepararKit(wasm);
  return conArena(() => ({
    formas: Object.fromEntries(FORMAS.map((f) => [f, aPoligonos(kit.perfilForma(f))])) as Record<Forma, Poligonos>,
    iconos: Object.fromEntries(ICONOS.map((i) => [i, aPoligonos(kit.icono(i, 100))])) as Record<Icono, Poligonos>,
  }));
}
