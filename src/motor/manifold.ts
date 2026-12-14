// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Inicialización única del módulo WASM de Manifold.
 * En navegador se indica la URL del .wasm (Vite la resuelve); en Node se usa la ruta por defecto.
 */
import Module from 'manifold-3d';
import type { ManifoldToplevel } from 'manifold-3d';

let promesa: Promise<ManifoldToplevel> | null = null;

export function iniciarManifold(wasmUrl?: string): Promise<ManifoldToplevel> {
  if (!promesa) {
    promesa = Module(wasmUrl ? { locateFile: () => wasmUrl } : undefined).then((m) => {
      m.setup();
      return m;
    });
  }
  return promesa;
}
