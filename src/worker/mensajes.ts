/** Protocolo tipado entre la interfaz y el worker de geometría. */
import type { Informe } from '../motor/tipos';

export type Peticion =
  | { tipo: 'procesar'; id: number; plantilla: string; parametros: Record<string, unknown> }
  | { tipo: 'exportar'; id: number; formato: 'stl' | '3mf'; nombre: string; color?: string };

export type Respuesta =
  | { tipo: 'listo' }
  | { tipo: 'resultado'; id: number; parametros: Record<string, unknown>; posiciones: Float32Array; indices: Uint32Array; informe: Informe; milisegundos: number }
  | { tipo: 'archivo'; id: number; bytes: Uint8Array; mime: string; extension: string }
  | { tipo: 'error'; id: number; mensaje: string };
