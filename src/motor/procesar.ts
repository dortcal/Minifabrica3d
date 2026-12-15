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
import { aPoligonos, type Poligonos } from './poligonos';
import type { Informe, Malla, PlanoPieza } from './tipos';

export type Plano = PlanoPieza<Poligonos>;

export interface Resultado<P> {
  parametros: P;
  malla: Malla;
  informe: Informe;
  /** Vista desde arriba (si la plantilla la ofrece), en contornos listos para dibujar. */
  plano?: Plano;
  efectivos?: Record<string, number>;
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
    const pl = pieza.plano;
    const plano: Plano | undefined = pl && {
      base: aPoligonos(pl.base),
      capas: pl.capas.map((c) => ({ nombre: c.nombre, perfil: aPoligonos(c.perfil) })),
      movil: pl.movil && { nombre: pl.movil.nombre, perfil: aPoligonos(pl.movil.perfil), ancla: pl.movil.ancla },
    };
    return { parametros, malla, informe, plano, efectivos: pieza.efectivos, milisegundos: Math.round(performance.now() - t0) };
  });
}
