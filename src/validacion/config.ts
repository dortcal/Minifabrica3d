// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Límites de fabricación configurables (por defecto: FDM, boquilla 0,4 mm, PLA). Ver docs/PRINTABILITY_RULES.md */
export interface ConfigImpresion {
  /** Volumen de impresión de la impresora (mm). */
  cama: { x: number; y: number; z: number };
  /** Grosor mínimo de un trazo de texto o dibujo (mm): 2 pasadas de boquilla de 0,4. */
  grosorMinimoDetalle: number;
  /** Porcentaje del área de un detalle por debajo del grosor mínimo a partir del cual se avisa. */
  porcentajeFinoAviso: number;
  /** Lado mínimo recomendable de una pieza (mm). */
  ladoMinimo: number;
  /** Volumen a partir del cual se informa al docente (mm³). */
  volumenGrande: number;
}

export const CONFIG_POR_DEFECTO: ConfigImpresion = {
  cama: { x: 180, y: 180, z: 180 },
  grosorMinimoDetalle: 0.8,
  porcentajeFinoAviso: 5,
  ladoMinimo: 15,
  volumenGrande: 40000,
};
