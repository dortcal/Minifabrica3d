// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Canal completo: parámetros → sólido → validación → malla.
 * Todo ocurre dentro de un Arena: al salir no queda memoria WASM reservada.
 */
import type { ManifoldToplevel } from 'manifold-3d';
import { aMalla } from '../exportar/malla';
import { normalizarParametros, type Plantilla } from '../plantillas/tipos';
import { CONFIG_POR_DEFECTO, type ConfigImpresion } from '../validacion/config';
import { inspeccionar } from '../validacion/inspeccionar';
import { fuenteCargada } from './fuentes';
import { Kit } from './kit';
import { conArena, instrumentarManifold } from './memoria';
import type { Informe, Malla } from './tipos';

export interface Resultado<P> {
  parametros: P;
  malla: Malla;
  informe: Informe;
  milisegundos: number;
}

let kit: Kit | null = null;

export function prepararKit(wasm: ManifoldToplevel): Kit {
  if (!kit) {
    instrumentarManifold(wasm);
    kit = new Kit(wasm);
  }
  return kit;
}

export function procesar<P extends object>(
  wasm: ManifoldToplevel, plantilla: Plantilla<P>, entrada: Partial<P>, config: ConfigImpresion = CONFIG_POR_DEFECTO,
): Resultado<P> {
  const k = prepararKit(wasm);
  const t0 = performance.now();
  const parametros = normalizarParametros(plantilla, entrada);
  return conArena(() => {
    const pieza = plantilla.build(parametros, { kit: k, fuente: fuenteCargada });
    pieza.avisos.push(...(plantilla.reglas?.(parametros) ?? []));
    const malla = aMalla(pieza.solido);
    const informe = inspeccionar(pieza, malla, config);
    return { parametros, malla, informe, milisegundos: Math.round(performance.now() - t0) };
  });
}
