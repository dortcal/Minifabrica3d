// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Protocolo tipado entre la interfaz y el worker de geometría. */
import type { Formato } from '../exportar/formatos';
import type { Miniaturas } from '../motor/miniaturas';
import type { Plano } from '../motor/procesar';
import type { Informe, PartesColor, PiezaMontada } from '../motor/tipos';

export type Peticion =
  | { tipo: 'procesar'; id: number; plantilla: string; parametros: Record<string, unknown>; dosColores?: boolean }
  | { tipo: 'exportar'; id: number; formato: Formato; nombre: string; color?: string; color2?: string }
  | { tipo: 'miniaturas'; id: number };

export type Respuesta =
  | { tipo: 'listo' }
  | { tipo: 'resultado'; id: number; parametros: Record<string, unknown>; posiciones: Float32Array; indices: Uint32Array; partes?: PartesColor; informe: Informe; plano?: Plano; efectivos?: Record<string, number>; montaje?: PiezaMontada[]; milisegundos: number }
  | { tipo: 'archivo'; id: number; bytes: Uint8Array; mime: string; extension: string }
  | { tipo: 'miniaturas'; id: number; miniaturas: Miniaturas }
  | { tipo: 'error'; id: number; mensaje: string };
