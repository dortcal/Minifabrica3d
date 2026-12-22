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
  /**
   * Valores que el motor ha tenido que ajustar al construir (p. ej. la altura real de las letras
   * cuando no cabían). La interfaz los usa para que nada cambie de golpe al cambiar de modo.
   */
  efectivos?: Record<string, number>;
  /** Vista desde arriba para colocar cosas a mano en la interfaz (opcional). */
  plano?: PlanoPieza<CrossSection>;
}

/**
 * Vista 2D de la cara superior: la base (con sus agujeros) y las capas de decoración.
 * `movil` es la capa que el alumno puede arrastrar, colocada con su centro en `ancla`.
 */
export interface PlanoPieza<T> {
  base: T;
  capas: { nombre: string; perfil: T }[];
  movil?: { nombre: string; perfil: T; ancla: Vec2 };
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

/** Cómo se llama cada parte a dos colores en la interfaz y en el 3MF. */
export interface NombresPartes { base: string; detalle: string }
export const PARTES_POR_DEFECTO: NombresPartes = { base: 'base', detalle: 'letras y dibujos' };
