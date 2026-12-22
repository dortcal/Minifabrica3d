// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Gestión de memoria WASM.
 *
 * Los objetos de Manifold (CrossSection, Manifold) viven en memoria WASM y NO los libera el
 * recolector de basura de JavaScript. Como el modelo se regenera con cada pulsación del alumno,
 * cualquier fuga acabaría bloqueando la pestaña. Solución: todo objeto creado durante una
 * construcción se registra en un «Arena» y se libera de golpe al terminar.
 *
 * Para no depender de que cada línea de código recuerde registrar sus objetos, se envuelven una
 * sola vez los métodos de las clases de Manifold (instrumentarManifold).
 */
import type { ManifoldToplevel } from 'manifold-3d';

interface Borrable { delete(): void }

let arenaActual: Set<Borrable> | null = null;
let instrumentado = false;
/** Contadores para detectar fugas en las pruebas. */
export const contadores = { registrados: 0, liberados: 0 };

function registrar(resultado: unknown, clases: Function[]): void {
  if (!arenaActual) return;
  const anotar = (x: unknown) => {
    if (x && clases.some((c) => x instanceof c) && !arenaActual!.has(x as Borrable)) {
      arenaActual!.add(x as Borrable);
      contadores.registrados++;
    }
  };
  if (Array.isArray(resultado)) resultado.forEach(anotar);
  else anotar(resultado);
}

export function instrumentarManifold(m: ManifoldToplevel): void {
  if (instrumentado) return;
  instrumentado = true;
  // Desde manifold-3d 4, `Manifold` es una función envoltorio: sus métodos y los objetos que devuelven
  // cuelgan de la clase interna, un escalón más arriba en la cadena de prototipos. Hay que recorrerla.
  const clases: Function[] = [];
  for (const clase of [m.CrossSection, m.Manifold] as Function[]) {
    const prototipos = cadenaDePrototipos(clase.prototype);
    clases.push(prototipos.at(-1)!.constructor);
    for (const obj of [clase as unknown as Record<string, unknown>, ...prototipos]) envolver(obj, clases);
  }
}

/** Prototipos propios de una clase de Manifold, sin la base común de embind (la que define `delete`). */
function cadenaDePrototipos(inicio: object): Record<string, unknown>[] {
  const cadena: Record<string, unknown>[] = [];
  for (let p: object | null = inicio; p && !Object.hasOwn(p, 'delete'); p = Object.getPrototypeOf(p)) {
    cadena.push(p as Record<string, unknown>);
  }
  return cadena;
}

/** Sustituye cada método por otro que además registra en el Arena los objetos que devuelve. */
function envolver(obj: Record<string, unknown>, clases: Function[]): void {
  for (const nombre of Object.getOwnPropertyNames(obj)) {
    if (['constructor', 'prototype', 'length', 'name'].includes(nombre)) continue;
    const desc = Object.getOwnPropertyDescriptor(obj, nombre);
    if (!desc || typeof desc.value !== 'function' || !desc.writable) continue;
    const original = desc.value as (...a: unknown[]) => unknown;
    obj[nombre] = function (this: unknown, ...args: unknown[]) {
      const r = original.apply(this, args);
      registrar(r, clases);
      return r;
    };
  }
}

/** Registra manualmente objetos creados con `new` (los constructores no se pueden envolver). */
export function seguir<T extends Borrable>(obj: T): T {
  if (arenaActual && !arenaActual.has(obj)) {
    arenaActual.add(obj);
    contadores.registrados++;
  }
  return obj;
}

/**
 * Ejecuta `fn` dentro de un Arena. Todo objeto WASM creado dentro se libera al terminar,
 * salvo los que `fn` devuelva en `conservar` (que pasan a ser responsabilidad del llamador).
 */
export function conArena<T>(fn: () => T, conservar: (r: T) => Borrable[] = () => []): T {
  const anterior = arenaActual;
  const arena = new Set<Borrable>();
  arenaActual = arena;
  try {
    const r = fn();
    for (const c of conservar(r)) if (arena.delete(c)) contadores.registrados--;
    return r;
  } finally {
    arenaActual = anterior;
    for (const o of arena) {
      try { o.delete(); contadores.liberados++; } catch { /* ya liberado */ }
    }
  }
}

export function tamanoArenaActual(): number {
  return arenaActual?.size ?? 0;
}
