// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Coloca las piezas de un diseño como quedan una vez montadas. Lógica pura: solo gira y desplaza puntos. */
import type { PiezaMontada } from './tipos';

/** Puntos (x, y, z seguidos) de la malla de la cama, movidos a su sitio en el montaje. */
export function montarPuntos(puntos: Float32Array, montaje: readonly PiezaMontada[]): Float32Array {
  const salida = new Float32Array(puntos.length);
  for (let i = 0; i < puntos.length; i += 3) {
    const x = puntos[i], y = puntos[i + 1], z = puntos[i + 2];
    const m = montaje.find(({ caja }) => x >= caja[0] && x <= caja[2] && y >= caja[1] && y <= caja[3]);
    if (!m) { salida.set([x, y, z], i); continue; }
    for (let f = 0; f < 3; f++) {
      salida[i + f] = m.giro[f * 3] * x + m.giro[f * 3 + 1] * y + m.giro[f * 3 + 2] * z + m.mover[f];
    }
  }
  return salida;
}

/** Medidas (mm) del diseño montado: ancho, fondo y alto. */
export function medidasMontado(puntos: Float32Array, montaje: readonly PiezaMontada[]): { ancho: number; fondo: number; alto: number } {
  const p = montarPuntos(puntos, montaje);
  const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < p.length; i++) {
    min[i % 3] = Math.min(min[i % 3], p[i]);
    max[i % 3] = Math.max(max[i % 3], p[i]);
  }
  return { ancho: max[0] - min[0], fondo: max[1] - min[1], alto: max[2] - min[2] };
}
