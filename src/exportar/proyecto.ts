/** Archivo de proyecto editable (.mf3d.json): guarda parámetros, no mallas. */
import { PLANTILLAS } from '../plantillas/registro';
import { normalizarParametros } from '../plantillas/tipos';

export const FORMATO_PROYECTO = 'minifabrica3d-proyecto';
export const VERSION_FORMATO = 1;

export interface Proyecto {
  formato: typeof FORMATO_PROYECTO;
  version: number;
  plantilla: string;
  versionPlantilla: number;
  nombre: string;
  parametros: Record<string, unknown>;
  modificado: string;
}

export function crearProyecto(plantilla: string, nombre: string, parametros: object, fecha = new Date()): Proyecto {
  const pl = PLANTILLAS[plantilla];
  if (!pl) throw new Error(`Plantilla desconocida: ${plantilla}`);
  return {
    formato: FORMATO_PROYECTO, version: VERSION_FORMATO, plantilla, versionPlantilla: pl.version,
    nombre: nombre.slice(0, 60), parametros: { ...parametros }, modificado: fecha.toISOString(),
  };
}

export function proyectoAJSON(p: Proyecto): string {
  return JSON.stringify(p, null, 2);
}

export class ErrorProyecto extends Error {}

/** Lee y valida un proyecto. Nunca confía en el archivo: normaliza todos los parámetros. */
export function leerProyecto(texto: string): Proyecto {
  let datos: unknown;
  try { datos = JSON.parse(texto); } catch { throw new ErrorProyecto('El archivo no es un proyecto de Mini Fábrica 3D.'); }
  const d = datos as Partial<Proyecto>;
  if (!d || d.formato !== FORMATO_PROYECTO) throw new ErrorProyecto('El archivo no es un proyecto de Mini Fábrica 3D.');
  if (typeof d.version !== 'number' || d.version > VERSION_FORMATO) throw new ErrorProyecto('Este proyecto se creó con una versión más nueva de Mini Fábrica 3D.');
  const pl = typeof d.plantilla === 'string' ? PLANTILLAS[d.plantilla] : undefined;
  if (!pl) throw new ErrorProyecto('Este proyecto usa un tipo de objeto que no conocemos.');
  const parametros = normalizarParametros(pl, (d.parametros ?? {}) as object);
  return {
    formato: FORMATO_PROYECTO, version: VERSION_FORMATO, plantilla: d.plantilla!, versionPlantilla: pl.version,
    nombre: typeof d.nombre === 'string' ? d.nombre.slice(0, 60) : 'Mi diseño',
    parametros: parametros as Record<string, unknown>,
    modificado: typeof d.modificado === 'string' ? d.modificado : new Date().toISOString(),
  };
}
