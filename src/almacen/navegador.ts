// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Almacén de «Mis diseños» en IndexedDB (idb-keyval), con respaldo en memoria si no está disponible. */
import { createStore, del, get, set, values } from 'idb-keyval';
import { almacenEnMemoria, Disenos, type Almacen } from './disenos';

function almacenIndexedDB(): Almacen {
  const tienda = createStore('pequefabrica3d', 'disenos');
  return {
    get: (k) => get(k, tienda),
    set: (k, v) => set(k, v, tienda),
    del: (k) => del(k, tienda),
    values: () => values(tienda),
  };
}

let instancia: Disenos | null = null;

export function misDisenos(): Disenos {
  if (!instancia) {
    instancia = new Disenos(typeof indexedDB === 'undefined' ? almacenEnMemoria() : almacenIndexedDB());
    // Pide al navegador que no borre estos datos por falta de espacio (puede negarse; no pasa nada).
    void navigator.storage?.persist?.().catch(() => undefined);
  }
  return instancia;
}
