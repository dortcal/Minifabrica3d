// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Tipos compartidos del motor. Todas las medidas en milímetros. */
import type { CrossSection, Manifold } from 'manifold-3d';

export type Vec2 = [number, number];
export type Contorno = Vec2[];

/** Malla triangular lista para visualizar o exportar (z hacia arriba, mm). */
export interface Malla {
  /** x,y,z por vértice */
  posiciones: Float32Array;
  /** 3 índices por triángulo, orientación antihoraria vista desde fuera */
  indices: Uint32Array;
}

/** Resultado de construir una plantilla. */
export interface Pieza {
  solido: Manifold;
  /** Perfiles 2D de detalles (texto, iconos) para comprobar grosores mínimos. */
  detalles: { nombre: string; perfil: CrossSection }[];
  /** Avisos detectados durante la construcción (p. ej. caracteres no disponibles). */
  avisos: Aviso[];
  /** Número de piezas esperado (por defecto 1). */
  piezasEsperadas?: number;
}

export type Gravedad = 'bloqueo' | 'aviso' | 'info';

export interface Aviso {
  codigo: string;
  gravedad: Gravedad;
  /** Mensaje corto para el alumnado (10-12 años). */
  mensaje: string;
  /** Explicación opcional para «Quiero saber más» o el docente. */
  detalle?: string;
}

export interface Informe {
  imprimible: boolean;
  avisos: Aviso[];
  dimensiones: { x: number; y: number; z: number };
  volumenMm3: number;
  triangulos: number;
  piezas: number;
  /** Número de agujeros pasantes (género topológico). */
  agujeros: number;
  /** Solo en diseños a dos colores. */
  dosColores?: InformeColores;
}

export interface InformeColores {
  /** Volumen de la decoración (segundo color), en mm³. */
  volumenDetalleMm3: number;
  /**
   * Altura (mm) a la que termina la base y empieza la decoración. Solo existe si la decoración
   * está entera por encima de la base (letras que sobresalen): entonces se puede imprimir con un
   * solo cabezal cambiando el filamento a esa altura. Con letras incrustadas es null.
   */
  alturaCambio: number | null;
}

/** Las dos partes de un diseño a dos colores: juntas forman exactamente la pieza entera. */
export interface PartesColor {
  base: Malla;
  detalle: Malla;
}
