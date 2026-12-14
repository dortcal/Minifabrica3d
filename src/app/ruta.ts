// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Rutas con almohadilla (#/…): funcionan en GitHub Pages sin configurar el servidor. */
import { useSyncExternalStore } from 'react';

export type Ruta = { pagina: 'inicio' } | { pagina: 'editor'; plantilla: string };

export function leerRuta(hash: string): Ruta {
  const m = /^#\/crear\/([a-z0-9-]+)\/?$/.exec(hash);
  return m ? { pagina: 'editor', plantilla: m[1] } : { pagina: 'inicio' };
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
export const enlaceInicio = '#/';
