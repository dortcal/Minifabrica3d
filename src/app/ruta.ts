// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Rutas con almohadilla (#/…): funcionan en GitHub Pages sin configurar el servidor. */
import { useSyncExternalStore } from 'react';

export type Ruta =
  | { pagina: 'inicio' }
  | { pagina: 'imprimir' }
  | { pagina: 'editor'; plantilla: string }
  | { pagina: 'diseno'; id: string };

export function leerRuta(hash: string): Ruta {
  let m = /^#\/crear\/([a-z0-9-]+)\/?$/.exec(hash);
  if (m) return { pagina: 'editor', plantilla: m[1] };
  m = /^#\/diseno\/([A-Za-z0-9-]{1,64})\/?$/.exec(hash);
  if (m) return { pagina: 'diseno', id: m[1] };
  if (/^#\/imprimir\/?$/.test(hash)) return { pagina: 'imprimir' };
  return { pagina: 'inicio' };
}

const suscribir = (aviso: () => void) => {
  window.addEventListener('hashchange', aviso);
  return () => window.removeEventListener('hashchange', aviso);
};

export function useRuta(): Ruta {
  const hash = useSyncExternalStore(suscribir, () => window.location.hash);
  return leerRuta(hash);
}

export const enlaceEditor = (plantilla: string) => `#/crear/${plantilla}`;
export const enlaceDiseno = (id: string) => `#/diseno/${id}`;
export const enlaceInicio = '#/';
export const enlaceImprimir = '#/imprimir';
