// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Imágenes de prueba dibujadas con fórmulas (bordes suavizados, como una imagen real reducida). */
import { codificarImagen, type RejillaImagen } from '../src/motor/imagen';

/** Rejilla a partir de una «distancia con signo»: > 0 dentro del dibujo; el borde se suaviza 1 px. */
export function dibujar(ancho: number, alto: number, f: (x: number, y: number) => number): RejillaImagen {
  const tinta = new Uint8Array(ancho * alto);
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) tinta[y * ancho + x] = Math.round(255 * Math.min(1, Math.max(0, f(x, y) + 0.5)));
  }
  return { ancho, alto, tinta };
}

const circ = (x: number, y: number, cx: number, cy: number, r: number) => r - Math.hypot(x - cx, y - cy);

/** Cara sonriente: círculo con ojos y boca huecos (contornos con agujeros). */
export const CARA = codificarImagen(dibujar(120, 120, (x, y) => {
  const cara = circ(x, y, 60, 60, 56);
  const ojos = Math.max(circ(x, y, 40, 45, 9), circ(x, y, 80, 45, 9));
  const boca = Math.min(circ(x, y, 60, 62, 34) - 0, -circ(x, y, 60, 62, 24), 76 - y > 0 ? -(76 - y) : 99);
  return Math.min(cara, -ojos, -Math.max(boca, -99));
}));

/** Huella de perro: almohadilla y cuatro dedos separados (varias islas). */
export const HUELLA = codificarImagen(dibujar(140, 120, (x, y) => Math.max(
  // Almohadilla: elipse más ancha que alta.
  26 - Math.hypot((x - 70) / 1.25, y - 84),
  circ(x, y, 28, 52, 13), circ(x, y, 52, 24, 14), circ(x, y, 88, 24, 14), circ(x, y, 112, 52, 13),
)));
