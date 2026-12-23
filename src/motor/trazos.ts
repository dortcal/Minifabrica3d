// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Pinceles 2D para dibujar siluetas y dibujos con pocas líneas. Unidades propias de cada dibujo, y hacia arriba. */
import type { CrossSection } from 'manifold-3d';
import type { Kit } from './kit';
import type { Vec2 } from './tipos';

export interface Pinceles {
  une: (...p: CrossSection[]) => CrossSection;
  /** Círculo. */
  o: (x: number, y: number, r: number) => CrossSection;
  /** Elipse, girada `giro` grados. */
  elipse: (x: number, y: number, rx: number, ry: number, giro?: number) => CrossSection;
  /** Rectángulo centrado con esquinas redondas, girado `giro` grados. */
  caja: (x: number, y: number, ancho: number, alto: number, r?: number, giro?: number) => CrossSection;
  /** Polígono de lados rectos. */
  poli: (pts: Vec2[]) => CrossSection;
  /** Contorno cerrado y suave que pasa por los puntos. */
  blando: (pts: Vec2[]) => CrossSection;
  /** Trazo de grosor `g` con las puntas redondas; con `curvo`, pasa suave por los puntos. */
  trazo: (g: number, pts: Vec2[], curvo?: boolean) => CrossSection;
  /** La figura y su reflejo a izquierda y derecha. */
  par: (p: CrossSection) => CrossSection;
  /** Quita picos: redondea las esquinas que sobresalen (`r`) y las que entran (`r2`). */
  suaviza: (p: CrossSection, r: number, r2?: number) => CrossSection;
}

/** Curva de Catmull-Rom por los puntos (abierta o cerrada). */
function curva(pts: Vec2[], cerrada: boolean, pasos = 8): Vec2[] {
  const n = pts.length;
  const en = (i: number) => (cerrada ? pts[(i + n) % n] : pts[Math.min(n - 1, Math.max(0, i))]);
  const r: Vec2[] = [];
  for (let i = 0; i < (cerrada ? n : n - 1); i++) {
    const [a, b, c, d] = [en(i - 1), en(i), en(i + 1), en(i + 2)];
    for (let k = 0; k < pasos; k++) {
      const u = k / pasos;
      const f = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u ** 3);
      r.push([f(0), f(1)]);
    }
  }
  if (!cerrada) r.push(pts[n - 1]);
  return r;
}

export function pinceles(kit: Kit): Pinceles {
  const { CS } = kit;
  const une = (...p: CrossSection[]) => CS.union(p);
  const o = (x: number, y: number, r: number) => kit.circulo(r, x, y);
  return {
    une, o,
    elipse: (x, y, rx, ry, giro = 0) => CS.circle(1, 48).scale([rx, ry]).rotate(giro).translate([x, y]),
    caja: (x, y, ancho, alto, r = 0, giro = 0) => kit.rectanguloRedondeado(ancho, alto, r).rotate(giro).translate([x, y]),
    poli: (pts) => kit.poligono(pts),
    blando: (pts) => kit.poligono(curva(pts, true)),
    trazo: (g, pts, curvo = false) => {
      const c = (curvo ? curva(pts, false) : pts).map(([x, y]) => CS.circle(g / 2, 20).translate([x, y]));
      return c.length === 1 ? c[0] : CS.union(c.slice(1).map((d, i) => CS.hull([c[i], d])));
    },
    par: (p) => CS.union([p, p.mirror([1, 0])]),
    suaviza: (p, r, r2 = r) => p.offset(-r, 'Round', 2, 48).offset(r + r2, 'Round', 2, 48).offset(-r2, 'Round', 2, 48),
  };
}
