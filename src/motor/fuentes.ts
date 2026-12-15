// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Catálogo de fuentes (todas SIL OFL 1.1, empaquetadas con la web; nunca se cargan de un CDN). */
import opentype from 'opentype.js';

export type FuenteId = 'redonda' | 'divertida' | 'clara' | 'deportiva';

export interface InfoFuente {
  id: FuenteId;
  nombre: string;     // nombre para el alumnado
  familia: string;    // nombre real
  archivo: string;    // ruta dentro de node_modules
}

export const FUENTES: Record<FuenteId, InfoFuente> = {
  redonda: { id: 'redonda', nombre: 'Redonda', familia: 'Fredoka 700', archivo: '@fontsource/fredoka/files/fredoka-latin-700-normal.woff' },
  divertida: { id: 'divertida', nombre: 'Divertida', familia: 'Baloo 2 800', archivo: '@fontsource/baloo-2/files/baloo-2-latin-800-normal.woff' },
  clara: { id: 'clara', nombre: 'Clara', familia: 'Atkinson Hyperlegible 700', archivo: '@fontsource/atkinson-hyperlegible/files/atkinson-hyperlegible-latin-700-normal.woff' },
  deportiva: { id: 'deportiva', nombre: 'Deportiva', familia: 'Oswald 700', archivo: '@fontsource/oswald/files/oswald-latin-700-normal.woff' },
};

export type Fuente = opentype.Font;
const cache = new Map<FuenteId, Fuente>();

/** El cargador de bytes depende del entorno (fetch en navegador, fs en Node). */
export type CargadorBytes = (info: InfoFuente) => Promise<ArrayBuffer>;

export async function cargarFuente(id: FuenteId, cargar: CargadorBytes): Promise<Fuente> {
  let f = cache.get(id);
  if (!f) {
    f = opentype.parse(await cargar(FUENTES[id]));
    cache.set(id, f);
  }
  return f;
}

export function fuenteCargada(id: FuenteId): Fuente {
  const f = cache.get(id);
  if (!f) throw new Error(`Fuente no cargada: ${id}`);
  return f;
}
