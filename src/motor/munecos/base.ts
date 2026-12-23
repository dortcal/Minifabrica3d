// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Lo que comparten todas las piezas de un muñeco.
 *
 * El muñeco se imprime de pie, de una pieza y SIN soportes. La regla es la misma que en los trofeos:
 * nada que mire hacia abajo se abre más de 45°, salvo relieves de menos de 2 mm. Para conseguirlo,
 * toda bola que sobresale lleva por debajo un apoyo en diagonal que se esconde dentro del cuerpo.
 *
 * Medidas en mm. El frente mira a -y, z hacia arriba y los pies están en z = 0.
 */
import type { CrossSection, Manifold } from 'manifold-3d';
import type { Kit } from '../kit';
import type { Vec2 } from '../tipos';

export type V3 = [number, number, number];
const R45 = Math.SQRT1_2;

/** La cabeza ya colocada. `a`, `b` y `c` son sus medias medidas: ancho, fondo y alto (mm). */
export interface CabezaHecha {
  a: number; b: number; c: number;
  /** Altura del centro. */
  zc: number;
  /** La cabeza hinchada (o encogida, si es negativo) `d` mm. */
  cuerpo: (d: number) => Manifold;
}

export interface Taller {
  kit: Kit;
  /** Altura del muñeco hasta la coronilla: todo lo demás son fracciones suyas. */
  H: number;
  /** Radio de referencia de la cabeza. */
  R: number;
  /** Lo que sobresalen ojos, boca y dibujos (mm). */
  relieve: number;
  /** Trazo más fino que se dibuja (mm): dos pasadas y pico de una boquilla de 0,4. */
  trazo: number;
}

/** Las partes de cada pieza: `figura` va del primer color; `detalle`, del segundo. */
export interface Partes {
  figura?: Manifold[];
  detalle?: Manifold[];
  /** Del primer color aunque quede encima de un detalle (la borla blanca de un gorro rojo). */
  encima?: Manifold[];
}

/** Elipsoide centrado en `c`. */
export const elipsoide = (t: Taller, c: V3, r: V3, seg = 48): Manifold => t.kit.M.sphere(1, seg).scale(r).translate(c);

/**
 * Bola (o elipsoide) que sobresale hacia `fuera` (dirección horizontal), con su apoyo: una punta que
 * baja `largo` mm hacia dentro. La cara de abajo queda a 45°.
 */
export function bola(t: Taller, c: V3, r: number | V3, fuera: Vec2, largo: number, seg = 32): Manifold {
  const [rx, ry, rz] = typeof r === 'number' ? [r, r, r] : r;
  const n = Math.hypot(...fuera) || 1;
  const [ox, oy] = [fuera[0] / n, fuera[1] / n];
  const p = Math.hypot(ox * rx, oy * ry); // radio en la dirección hacia fuera
  const q = Math.hypot(p, rz);
  // Punto de la bola donde la superficie está justo a 45°, y desde ahí en diagonal hacia dentro.
  const h = (p * p) / q - largo * R45;
  return t.kit.M.hull([elipsoide(t, c, [rx, ry, rz], seg), [c[0] + ox * h, c[1] + oy * h, c[2] - (rz * rz) / q - largo * R45]]);
}

/** Cadena de bolas unidas: colas, cuernos, gorros torcidos… */
export function cadena(t: Taller, bolas: [V3, number][], seg = 24): Manifold {
  const e = bolas.map(([c, r]) => elipsoide(t, c, [r, r, r], seg));
  return t.kit.M.union(e.slice(1).map((m, i) => t.kit.M.hull([e[i], m])));
}

/**
 * Prisma con la silueta `perfil` (vista de frente) desde `y0` hacia atrás, bajando en diagonal:
 * así su cara de abajo no necesita soportes aunque la silueta flote delante de la barriga.
 * `estrecho` es la parte del ancho que conserva al final (para que lo ancho se recoja en el cuerpo).
 */
export function prismaInclinado(perfil: CrossSection, y0: number, largo: number, haciaAtras = true, estrecho = 1): Manifold {
  const s = haciaAtras ? 1 : -1;
  // extrude: x, y → plano; z → profundidad. Se lleva a (x, y0 + s·prof, alto − prof).
  const m = perfil.extrude(largo, 0, 0, [estrecho, 1]);
  // Columna a columna: x → ±x (para no invertir la malla), y → z, profundidad → (s·y, −z).
  return m.transform([1, 0, 0, 0, 0, 0, 1, 0, 0, s, -1, 0, 0, y0, 0, 1]);
}

/** Volumen de giro con el contorno derecho `lado` ([radio, z], de abajo arriba), aplastado en y. */
export function torneado(t: Taller, lado: Vec2[], ky = 1): Manifold {
  const pts = [...lado, ...[...lado].reverse().map(([x, y]): Vec2 => [-x, y])];
  return t.kit.revolucion(t.kit.poligono(pts)).scale([1, ky, 1]);
}

/** Suaviza un contorno de pocos puntos (Catmull-Rom). */
export function suave(pts: Vec2[], pasos = 6): Vec2[] {
  const r: Vec2[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    for (let k = 0; k < pasos; k++) {
      const u = k / pasos;
      const f = (n: 0 | 1) => 0.5 * (2 * p1[n] + (p2[n] - p0[n]) * u + (2 * p0[n] - 5 * p1[n] + 4 * p2[n] - p3[n]) * u * u + (3 * p1[n] - p0[n] - 3 * p2[n] + p3[n]) * u ** 3);
      r.push([f(0), f(1)]);
    }
  }
  r.push(pts[pts.length - 1]);
  return r;
}

/** Trazo de grosor `g` que sigue una línea, con las puntas redondas. */
export function linea(kit: Kit, pts: Vec2[], g: number): CrossSection {
  const c = pts.map(([x, y]) => kit.CS.circle(g / 2, 20).translate([x, y]));
  return kit.CS.union(c.slice(1).map((d, i) => kit.CS.hull([c[i], d])));
}

/** Arco de curva entre dos ángulos (grados), para bocas y ojos felices. */
export const arco = (cx: number, cy: number, r: number, desde: number, hasta: number, n = 14): Vec2[] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const a = ((desde + ((hasta - desde) * i) / n) * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
