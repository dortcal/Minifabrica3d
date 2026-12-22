// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Contornos 2D de las formas y los iconos para dibujar las tarjetas de la interfaz.
 * Salen del MISMO kit que construye las piezas: lo que el alumno elige es lo que se fabrica.
 */
import type { ManifoldToplevel } from 'manifold-3d';
import { ADORNOS, CONTORNOS, FORMAS, ICONOS, ORILLAS, PEANAS, REMATES, type Adorno, type Contorno, type Forma, type Icono, type Orilla, type Peana, type Remate } from './formas';
import { muestraAdorno, perfilOrilla, siluetaMedalla } from './medallas';
import { muestraPeana, muestraRemate } from './trofeos';
import { conArena } from './memoria';
import { prepararKit } from './procesar';

import { aPoligonos, type Poligonos } from './poligonos';

export type { Poligonos };

export interface Miniaturas {
  formas: Record<Forma, Poligonos>;
  iconos: Record<Icono, Poligonos>;
  contornos: Record<Contorno, Poligonos>;
  orillas: Record<Orilla, Poligonos>;
  adornos: Record<Adorno, Poligonos>;
  remates: Record<Remate, Poligonos>;
  peanas: Record<Peana, Poligonos>;
}


export function miniaturas(wasm: ManifoldToplevel): Miniaturas {
  const kit = prepararKit(wasm);
  return conArena(() => ({
    formas: Object.fromEntries(FORMAS.map((f) => [f, aPoligonos(kit.perfilForma(f))])) as Record<Forma, Poligonos>,
    iconos: Object.fromEntries(ICONOS.map((i) => [i, aPoligonos(kit.icono(i, 100))])) as Record<Icono, Poligonos>,
    // Tamaños pequeños para que los detalles (estrías, bolitas) se distingan en la tarjeta.
    contornos: Object.fromEntries(CONTORNOS.map((c) => [c, aPoligonos(siluetaMedalla(kit, c, 24).perfil)])) as Record<Contorno, Poligonos>,
    orillas: Object.fromEntries(ORILLAS.map((o) => [o, aPoligonos(perfilOrilla(kit, o, siluetaMedalla(kit, 'circulo', 24), 0))])) as Record<Orilla, Poligonos>,
    adornos: Object.fromEntries(ADORNOS.map((a) => [a, aPoligonos(muestraAdorno(kit, a))])) as Record<Adorno, Poligonos>,
    remates: Object.fromEntries(REMATES.map((r) => [r, aPoligonos(muestraRemate(kit, r))])) as Record<Remate, Poligonos>,
    peanas: Object.fromEntries(PEANAS.map((p) => [p, aPoligonos(muestraPeana(kit, p))])) as Record<Peana, Poligonos>,
  }));
}
