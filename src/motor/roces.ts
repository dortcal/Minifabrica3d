// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
import type { Malla } from './tipos';

/**
 * Aristas en las que una malla se roza a sí misma sin llegar a unirse. La malla es correcta, pero los
 * programas que sueldan los vértices iguales (PrusaSlicer) ven ahí una malla abierta y pueden rechazarla.
 */
export function contarRoces({ posiciones: v, indices: t }: Malla): number {
  const ids = new Map<string, number>();
  const soldado = new Uint32Array(v.length / 3);
  for (let i = 0; i < soldado.length; i++) {
    // Misma precisión con la que se escribe el archivo.
    const clave = `${Math.round(v[i * 3] * 1e5)},${Math.round(v[i * 3 + 1] * 1e5)},${Math.round(v[i * 3 + 2] * 1e5)}`;
    let id = ids.get(clave);
    if (id === undefined) ids.set(clave, (id = ids.size));
    soldado[i] = id;
  }
  const usos = new Map<number, number>();
  for (let i = 0; i < t.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      const a = soldado[t[i + j]], b = soldado[t[i + ((j + 1) % 3)]];
      const arista = Math.min(a, b) * ids.size + Math.max(a, b);
      usos.set(arista, (usos.get(arista) ?? 0) + 1);
    }
  }
  let roces = 0;
  for (const n of usos.values()) if (n !== 2) roces++;
  return roces;
}
