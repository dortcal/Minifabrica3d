// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Silueta de la camiseta (datos puros, sin WASM). Unidades propias del dibujo, y hacia arriba,
 * origen en el centro del borde inferior. El kit la convierte en perfil y la plantilla «camiseta»
 * usa los mismos puntos para colocar las franjas de las mangas: así siempre coinciden.
 */
import type { Vec2 } from './tipos';

/** Mitad derecha de la camiseta, de abajo arriba (la izquierda es su reflejo). */
export const CAMISETA = {
  /** Borde inferior y costado. */
  bajo: [45.2, 0] as Vec2,
  /** Axila: donde la manga se separa del cuerpo. */
  axila: [45.2, 100.5] as Vec2,
  /** Puño de la manga: esquina interior y exterior. */
  punoInterior: [48.5, 88] as Vec2,
  punoExterior: [75, 98] as Vec2,
  hombro: [61.5, 132.5] as Vec2,
  /** Arranque del cuello y punto más bajo de su curva (en el centro). */
  cuello: [30.5, 148] as Vec2,
  fondoCuello: 139,
};

/** Contorno completo (antihorario) con la curva del cuello como Bézier cuadrática. */
export function contornoCamiseta(segmentosCuello = 24): Vec2[] {
  const c = CAMISETA;
  const derecha: Vec2[] = [c.bajo, c.axila, c.punoInterior, c.punoExterior, c.hombro, c.cuello];
  const pts: Vec2[] = [[-c.bajo[0], c.bajo[1]], ...derecha];
  // Cuello: de (x, yc) a (-x, yc) pasando por (0, fondo). Punto de control: 2·fondo − yc.
  const [x0, y0] = c.cuello;
  const control = 2 * c.fondoCuello - y0;
  for (let i = 1; i < segmentosCuello; i++) {
    const t = i / segmentosCuello;
    pts.push([x0 * (1 - 2 * t), (1 - t) ** 2 * y0 + 2 * (1 - t) * t * control + t * t * y0]);
  }
  for (const p of [...derecha].reverse()) pts.push([-p[0], p[1]]);
  // El último punto (bajo izquierda) ya es el primero.
  pts.pop();
  return pts;
}
