// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * «Mis diseños»: diseños guardados en el propio navegador (IndexedDB). Nada sale del equipo.
 * El almacén real se inyecta: en el navegador es idb-keyval; en las pruebas, un Map en memoria.
 * Ojo: el navegador puede borrar estos datos (Safari lo hace tras días sin uso). La copia segura
 * es el archivo .pf3d.json que el alumno descarga.
 */
import { crearProyecto, leerProyecto, type Proyecto } from '../exportar/proyecto';

export interface Diseno {
  id: string;
  plantilla: string;
  nombre: string;
  parametros: Record<string, unknown>;
  color?: string;
  /** Color de la decoración: si existe, el diseño es a dos colores. */
  color2?: string;
  creado: string;
  modificado: string;
  /** Vista previa pequeña (data:image/webp o png). */
  miniatura?: string;
}

export interface Almacen {
  get(clave: string): Promise<unknown>;
  set(clave: string, valor: unknown): Promise<void>;
  del(clave: string): Promise<void>;
  values(): Promise<unknown[]>;
}

/** Límite para que un aula no llene el almacenamiento del navegador. */
export const MAXIMO_DISENOS = 60;

export const nuevoId = () =>
  (globalThis.crypto?.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`);

/** Miniatura propia: imagen rasterizada en data URL y de tamaño razonable (< 1 MB). */
const esMiniatura = (m: unknown): m is string =>
  typeof m === 'string' && m.length < 1_000_000 && /^data:image\/(webp|png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(m);

/** Valida lo leído del almacén pasando por el mismo filtro que un archivo de proyecto. */
function validar(dato: unknown): Diseno | null {
  const d = dato as Partial<Diseno> | null;
  if (!d || typeof d.id !== 'string') return null;
  try {
    const p = leerProyecto(JSON.stringify({ formato: 'pequefabrica3d-proyecto', version: 1, plantilla: d.plantilla, nombre: d.nombre, parametros: d.parametros, color: d.color, color2: d.color2, modificado: d.modificado }));
    return {
      id: d.id, plantilla: p.plantilla, nombre: p.nombre, parametros: p.parametros, color: p.color, color2: p.color2,
      creado: typeof d.creado === 'string' ? d.creado : p.modificado, modificado: p.modificado,
      miniatura: esMiniatura(d.miniatura) ? d.miniatura : undefined,
    };
  } catch {
    return null;
  }
}

export class Disenos {
  private almacen: Almacen;
  constructor(almacen: Almacen) { this.almacen = almacen; }

  async listar(): Promise<Diseno[]> {
    const todos = (await this.almacen.values()).map(validar).filter((d): d is Diseno => d !== null);
    return todos.sort((a, b) => b.modificado.localeCompare(a.modificado));
  }

  async obtener(id: string): Promise<Diseno | null> {
    return validar(await this.almacen.get(id));
  }

  /** Guarda (crea o actualiza). Si se supera el máximo, borra los más antiguos. */
  async guardar(d: Omit<Diseno, 'creado' | 'modificado'> & { creado?: string }, ahora = new Date()): Promise<Diseno> {
    const anterior = await this.obtener(d.id);
    const diseno = validar({ ...d, creado: anterior?.creado ?? d.creado ?? ahora.toISOString(), modificado: ahora.toISOString() });
    if (!diseno) throw new Error('No se ha podido guardar este diseño.');
    await this.almacen.set(d.id, diseno);
    const lista = await this.listar();
    for (const viejo of lista.slice(MAXIMO_DISENOS)) await this.almacen.del(viejo.id);
    return diseno;
  }

  async borrar(id: string): Promise<void> {
    await this.almacen.del(id);
  }

  /** Importa un archivo .pf3d.json como diseño nuevo. Lanza ErrorProyecto si no es válido. */
  async importar(texto: string, ahora = new Date()): Promise<Diseno> {
    const p = leerProyecto(texto);
    return this.guardar({ id: nuevoId(), plantilla: p.plantilla, nombre: p.nombre, parametros: p.parametros, color: p.color, color2: p.color2 }, ahora);
  }

  static aProyecto(d: Diseno): Proyecto {
    return crearProyecto(d.plantilla, d.nombre, d.parametros, { fecha: new Date(d.modificado), color: d.color, color2: d.color2 });
  }
}

/** Almacén en memoria (pruebas y navegadores sin IndexedDB, p. ej. modo privado antiguo). */
export function almacenEnMemoria(): Almacen {
  const m = new Map<string, unknown>();
  return {
    get: async (k) => structuredClone(m.get(k)),
    set: async (k, v) => { m.set(k, structuredClone(v)); },
    del: async (k) => { m.delete(k); },
    values: async () => [...m.values()].map((v) => structuredClone(v)),
  };
}
