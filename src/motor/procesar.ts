// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Canal completo: parámetros → sólido → validación → malla.
 * Todo ocurre dentro de un Arena: al salir no queda memoria WASM reservada.
 */
import type { Manifold, ManifoldToplevel } from 'manifold-3d';
import { aMalla } from '../exportar/malla';
import { normalizarParametros, type Plantilla } from '../plantillas/tipos';
import { CONFIG_POR_DEFECTO, type ConfigImpresion } from '../validacion/config';
import { inspeccionar } from '../validacion/inspeccionar';
import { fuenteCargada } from './fuentes';
import { Kit, type ParteColor } from './kit';
import { conArena, instrumentarManifold } from './memoria';
import { aPoligonos, type Poligonos } from './poligonos';
import { contarRoces } from './roces';
import type { Aviso, Informe, Malla, PartesColor, Pieza, PiezaMontada, PlanoPieza } from './tipos';

export type Plano = PlanoPieza<Poligonos>;

export interface Resultado<P> {
  parametros: P;
  /** Malla de la pieza entera: es la que se valida y la que va al STL. */
  malla: Malla;
  /** Solo a dos colores: base y decoración por separado (para el visor y el 3MF). */
  partes?: PartesColor;
  informe: Informe;
  /** Vista desde arriba (si la plantilla la ofrece), en contornos listos para dibujar. */
  plano?: Plano;
  efectivos?: Record<string, number>;
  montaje?: PiezaMontada[];
  milisegundos: number;
}

export interface OpcionesProceso {
  /** Separa la decoración (relieves y grabados) para imprimirla con un segundo filamento. */
  dosColores?: boolean;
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
  opciones: OpcionesProceso = {},
): Resultado<P> {
  const k = prepararKit(wasm);
  const t0 = performance.now();
  const parametros = normalizarParametros(plantilla, entrada);
  return conArena(() => {
    k.empezarColores(Boolean(opciones.dosColores));
    let pieza: Pieza;
    let segundo: ParteColor[];
    try {
      pieza = plantilla.build(parametros, { kit: k, fuente: fuenteCargada });
    } finally {
      segundo = k.terminarColores();
    }
    pieza.avisos.push(...(plantilla.reglas?.(parametros) ?? []));
    const malla = aMalla(pieza.solido);
    const informe = inspeccionar(pieza, malla, config);
    let partes: PartesColor | undefined;
    if (opciones.dosColores) {
      const r = separarColores(k, pieza.solido, segundo);
      if (r) {
        partes = r.partes;
        informe.dosColores = r.informe;
      } else {
        informe.avisos.push(plantilla.sinSegundoColor ? { ...AVISO_SIN_DECORACION, mensaje: plantilla.sinSegundoColor } : AVISO_SIN_DECORACION);
      }
    }
    const pl = pieza.plano;
    const plano: Plano | undefined = pl && {
      base: aPoligonos(pl.base),
      capas: pl.capas.map((c) => ({ nombre: c.nombre, perfil: aPoligonos(c.perfil) })),
      movil: pl.movil && { nombre: pl.movil.nombre, perfil: aPoligonos(pl.movil.perfil), ancla: pl.movil.ancla },
    };
    return { parametros, malla, partes, informe, plano, efectivos: pieza.efectivos, montaje: pieza.montaje, milisegundos: Math.round(performance.now() - t0) };
  });
}

const AVISO_SIN_DECORACION: Aviso = {
  codigo: 'C1_SIN_DECORACION', gravedad: 'info',
  mensaje: 'Para usar el segundo color, escribe algo o añade un dibujo.',
};

/** Lo que se puede mover el corte entre colores (mm) para que las partes no se rocen: no se nota al imprimir. */
const MARGENES_CORTE = [-0.02, 0.02, -0.04, 0.04, -0.06, 0.06, -0.08, 0.08, -0.1, 0.12, -0.15];

/**
 * Divide la pieza en base (primer color) y decoración (segundo color) sin solaparlas:
 * decoración = lo apuntado por el kit dentro de la pieza; base = pieza − decoración.
 * Así las dos partes juntas son exactamente la pieza que se ha validado y que se ve.
 */
function separarColores(k: Kit, solido: Manifold, segundo: ParteColor[]) {
  if (segundo.length === 0 || solido.isEmpty()) return null;
  const separar = (margen: number) => {
    const detalle = k.M.union(segundo.map((s) => (typeof s === 'function' ? s(margen) : s))).intersect(solido);
    const base = solido.subtract(detalle);
    return { detalle, base, mallas: { base: aMalla(base), detalle: aMalla(detalle) } };
  };
  let corte = separar(0);
  if (corte.detalle.isEmpty() || corte.detalle.volume() < 1e-3) return null;
  if (segundo.some((s) => typeof s === 'function')) {
    // En las figuras el corte sigue paredes del relieve y las partes pueden rozarse: se queda el corte más limpio.
    const roces = (c: typeof corte) => contarRoces(c.mallas.detalle) + contarRoces(c.mallas.base);
    let menos = roces(corte);
    for (const margen of MARGENES_CORTE) {
      if (!menos) break;
      const otro = separar(margen), n = roces(otro);
      if (n < menos) { menos = n; corte = otro; }
    }
  }
  const { detalle, base, mallas } = corte;
  const cajaBase = base.boundingBox();
  const cajaDetalle = detalle.boundingBox();
  // Se puede imprimir con un cabezal (cambio de filamento por altura) si nada de la base
  // sobresale por encima del punto donde empieza la decoración.
  const alturaCambio = cajaBase.max[2] <= cajaDetalle.min[2] + 1e-4 ? Math.round(cajaDetalle.min[2] * 100) / 100 : null;
  return {
    partes: mallas,
    informe: { volumenDetalleMm3: Math.round(detalle.volume() * 100) / 100, alturaCambio },
  };
}
