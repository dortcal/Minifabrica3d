// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Archivo de proyecto editable (.pf3d.json): guarda parámetros, no mallas. */
import { PLANTILLAS } from '../plantillas/registro';
import { normalizarParametros } from '../plantillas/tipos';
import { APLICACION } from '../creditos';

export const FORMATO_PROYECTO = 'pequefabrica3d-proyecto';
/** Nombre del formato antes de llamarse PequeFábrica 3D: se sigue aceptando al abrir. */
const FORMATOS_ANTERIORES = ['minifabrica3d-proyecto'];
export const VERSION_FORMATO = 1;

export interface Proyecto {
  formato: typeof FORMATO_PROYECTO;
  version: number;
  plantilla: string;
  versionPlantilla: number;
  nombre: string;
  parametros: Record<string, unknown>;
  /** Color de filamento elegido para la vista previa y el 3MF (#rrggbb). Opcional. */
  color?: string;
  /** Color de la decoración. Si existe, el diseño es a dos colores. Opcional. */
  color2?: string;
  modificado: string;
}

const esColor = (c: unknown): c is string => typeof c === 'string' && /^#[0-9a-fA-F]{6}$/.test(c);

export function crearProyecto(plantilla: string, nombre: string, parametros: object, extra: { fecha?: Date; color?: string; color2?: string } = {}): Proyecto {
  const fecha = extra.fecha ?? new Date();
  const pl = PLANTILLAS[plantilla];
  if (!pl) throw new Error(`Plantilla desconocida: ${plantilla}`);
  return {
    formato: FORMATO_PROYECTO, version: VERSION_FORMATO, plantilla, versionPlantilla: pl.version,
    nombre: nombre.slice(0, 60), parametros: { ...parametros },
    ...(esColor(extra.color) ? { color: extra.color.toLowerCase() } : {}),
    ...(esColor(extra.color2) ? { color2: extra.color2.toLowerCase() } : {}),
    modificado: fecha.toISOString(),
  };
}

export function proyectoAJSON(p: Proyecto): string {
  return JSON.stringify(p, null, 2);
}

export class ErrorProyecto extends Error {}

/** Lee y valida un proyecto. Nunca confía en el archivo: normaliza todos los parámetros. */
export function leerProyecto(texto: string): Proyecto {
  let datos: unknown;
  try { datos = JSON.parse(texto); } catch { throw new ErrorProyecto(`El archivo no es un proyecto de ${APLICACION}.`); }
  const d = datos as Partial<Proyecto>;
  if (!d || !(d.formato === FORMATO_PROYECTO || FORMATOS_ANTERIORES.includes(String(d.formato)))) throw new ErrorProyecto(`El archivo no es un proyecto de ${APLICACION}.`);
  if (typeof d.version !== 'number' || d.version > VERSION_FORMATO) throw new ErrorProyecto(`Este proyecto se creó con una versión más nueva de ${APLICACION}.`);
  const pl = typeof d.plantilla === 'string' ? PLANTILLAS[d.plantilla] : undefined;
  if (!pl) throw new ErrorProyecto('Este proyecto usa un tipo de objeto que no conocemos.');
  const parametros = normalizarParametros(pl, (d.parametros ?? {}) as object);
  return {
    formato: FORMATO_PROYECTO, version: VERSION_FORMATO, plantilla: d.plantilla!, versionPlantilla: pl.version,
    nombre: typeof d.nombre === 'string' ? d.nombre.slice(0, 60) : 'Mi diseño',
    parametros: parametros as Record<string, unknown>,
    ...(esColor(d.color) ? { color: d.color.toLowerCase() } : {}),
    ...(esColor(d.color2) ? { color2: d.color2.toLowerCase() } : {}),
    modificado: typeof d.modificado === 'string' ? d.modificado : new Date().toISOString(),
  };
}
