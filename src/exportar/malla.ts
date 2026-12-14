// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
import type { Manifold } from 'manifold-3d';
import type { Malla } from '../motor/tipos';

/** Extrae una malla JS (copias, independientes de la memoria WASM). */
export function aMalla(m: Manifold): Malla {
  const mesh = m.getMesh();
  const { numProp, vertProperties: vp, triVerts } = mesh;
  const nv = vp.length / numProp;
  const posiciones = new Float32Array(nv * 3);
  for (let i = 0; i < nv; i++) {
    posiciones[i * 3] = vp[i * numProp];
    posiciones[i * 3 + 1] = vp[i * numProp + 1];
    posiciones[i * 3 + 2] = vp[i * numProp + 2];
  }
  return { posiciones, indices: new Uint32Array(triVerts) };
}
