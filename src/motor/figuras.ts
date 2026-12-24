// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Figuras geométricas apiladas (hasta tres). Se imprimen de pie, en una pieza y sin soportes: si una
 * pieza es más ancha que la de debajo, el motor añade un embudo a 45° que la sostiene.
 */
import type { CrossSection, Manifold } from 'manifold-3d';
import type { Kit } from './kit';
import type { Vec2 } from './tipos';

export const CUERPOS_GEOMETRICOS = ['cubo', 'cilindro', 'esfera', 'cono', 'piramide', 'hexagono', 'estrella', 'cupula',
  'huevo', 'barril', 'gema', 'triangulo', 'flor', 'engranaje'] as const;
export type CuerpoGeometrico = (typeof CUERPOS_GEOMETRICOS)[number];

/** Las que tienen esquinas o picos: se pueden retorcer. */
export const RETORCIBLES: ReadonlySet<CuerpoGeometrico> = new Set(['cubo', 'hexagono', 'estrella', 'triangulo', 'flor', 'engranaje']);

/** De las que se retuercen: hasta dónde llega el círculo que cabe dentro (parte del radio). */
const DENTRO: Partial<Record<CuerpoGeometrico, number>> = { cubo: 1, cilindro: 1, hexagono: 0.86, estrella: 0.55, triangulo: 0.55, flor: 0.7, engranaje: 0.78 };

export interface Piso { forma: CuerpoGeometrico; ancho: number; alto: number }

export interface PisoHecho {
  /** La figura hinchada `d` mm, ya en su sitio. */
  cuerpo: (d: number) => Manifold;
  /** Altura del centro de la cara, y radio del círculo que cabe en ella. */
  zc: number;
  radioCara: number;
}

/** Por dónde se corta la esfera para que se apoye bien (fracción de su media altura). */
const APOYO_ESFERA = 0.9;
/** Hasta dónde se hunde lo que va encima de algo redondo. */
const HUNDIDO = 0.8;
/** Ancho que conserva arriba un cono o una pirámide cuando llevan algo encima. */
const TRUNCADO = 0.42;

/** Lo ensancha o encoge para que mida `ancho` de lado a lado. */
const aLoAncho = (cs: CrossSection, ancho: number): CrossSection => {
  const { min, max } = cs.bounds();
  const e = ancho / (max[0] - min[0]);
  return cs.scale([e, e]);
};
/** `n` copias repartidas en círculo. */
const enCorro = (n: number, una: (x: number, y: number, w: number) => CrossSection): CrossSection[] =>
  Array.from({ length: n }, (_, i) => (i * 2 * Math.PI) / n).map((w) => una(Math.cos(w), Math.sin(w), w));

/** Planta de las figuras que se levantan rectas. */
function planta(kit: Kit, forma: CuerpoGeometrico, ancho: number): CrossSection {
  switch (forma) {
    case 'cubo': return kit.rectanguloRedondeado(ancho, ancho, Math.min(1.2, ancho * 0.06));
    case 'piramide': return kit.CS.square([ancho, ancho], true);
    case 'hexagono': return kit.poligonoRegular(6, ancho / 2, 0);
    case 'estrella': return kit.perfilEstrella(5, 0.58, ancho / 2).offset(-0.6, 'Round', 2, 16).offset(0.6, 'Round', 2, 16);
    case 'triangulo': return aLoAncho(kit.poligonoRegular(3, ancho / 2).offset(-0.6, 'Round', 2, 16).offset(0.6, 'Round', 2, 16), ancho);
    case 'flor': return aLoAncho(kit.CS.union([kit.circulo(0.7), ...enCorro(6, (x, y) => kit.circulo(0.36, 0.64 * x, 0.64 * y))]), ancho);
    case 'engranaje': return aLoAncho(kit.CS.union([kit.circulo(0.8), ...enCorro(10, (_x, _y, w) =>
      kit.poligono([[0, -0.17], [0.8, -0.17], [1, -0.1], [1, 0.1], [0.8, 0.17], [0, 0.17]])
        .rotate((w * 180) / Math.PI))]), ancho);
    default: return kit.CS.circle(ancho / 2, 96);
  }
}

/** Grados que se puede retorcer sin que las esquinas cuelguen a más de 45°. */
export const giroMaximo = ({ ancho, alto }: Piso): number => ((alto / (ancho * 0.72)) * 180) / Math.PI;

function levantar(kit: Kit, piso: Piso, giro: number, cubierto: boolean): PisoHecho & { arriba: number; radioArriba: number; huella: CrossSection } {
  const { forma, ancho, alto } = piso;
  const r = ancho / 2;
  const base = planta(kit, forma, ancho);
  switch (forma) {
    case 'esfera': {
      const c = alto / (1 + APOYO_ESFERA);
      const zc = APOYO_ESFERA * c;
      const cuerpo = (d: number) => kit.M.hull([
        kit.M.sphere(1, 96).scale([r + d, r + d, c + d]).translate([0, 0, zc]), [0, 0, zc - Math.hypot(r, c) - d * Math.SQRT2],
      ]).trimByPlane([0, 0, 1], 0);
      return { cuerpo, zc, radioCara: Math.min(r, c), arriba: cubierto ? zc + HUNDIDO * c : alto, radioArriba: 0.6 * r, huella: kit.circulo(Math.max(1, Math.hypot(r, c) - zc)) };
    }
    case 'huevo': {
      // Media bola abajo y otra más alta arriba.
      const c = alto / (1 + APOYO_ESFERA + 0.45), c2 = 1.45 * c;
      const zc = APOYO_ESFERA * c;
      const bola = (d: number, k: number) => kit.M.sphere(1, 96).scale([r + d, r + d, k + d]);
      const cuerpo = (d: number) => kit.M.hull([
        bola(d, c).translate([0, 0, zc]), bola(d, c2).trimByPlane([0, 0, 1], 0).translate([0, 0, zc]), [0, 0, zc - Math.hypot(r, c) - d * Math.SQRT2],
      ]).trimByPlane([0, 0, 1], 0);
      return { cuerpo, zc: zc + 0.15 * c, radioCara: 0.9 * Math.min(r, c), arriba: cubierto ? zc + HUNDIDO * c2 : alto, radioArriba: 0.6 * r, huella: kit.circulo(Math.max(1, Math.hypot(r, c) - zc)) };
    }
    case 'barril': {
      // La curva sale del suelo a menos de 45°.
      const r0 = r - Math.min(0.22 * r, alto / 4.4);
      const lado = Array.from({ length: 25 }, (_, i): Vec2 => [r0 + (r - r0) * (1 - (i / 12 - 1) ** 2), (i / 24) * alto]);
      const cuerpo = (d: number) => kit.revolucion(kit.poligono([[0, 0], ...lado.map(([x, z]): Vec2 => [x + d, z]), [0, alto]]));
      return { cuerpo, zc: alto / 2, radioCara: Math.min(0.9 * r, 0.47 * alto), arriba: alto, radioArriba: r0, huella: kit.circulo(r0) };
    }
    case 'gema': {
      // Piedra tallada de ocho caras: se abre a 45° como mucho y acaba en una mesa plana.
      const z1 = 0.55 * alto, pie = Math.max(0.35 * r, r - 0.95 * z1);
      const cuerpo = (d: number) => {
        const corte = (radio: number, z: number) => kit.extruir(kit.poligonoRegular(8, (radio + d) / Math.cos(Math.PI / 8), Math.PI / 8), 0.01, z);
        return kit.M.hull([corte(pie, 0), corte(r, z1), corte(r, z1 + 0.08 * alto), corte(0.6 * r, alto - 0.01)]);
      };
      return { cuerpo, zc: 0.6 * alto, radioCara: Math.min(0.7 * r, 0.36 * alto), arriba: alto, radioArriba: 0.6 * r, huella: kit.poligonoRegular(8, pie / Math.cos(Math.PI / 8), Math.PI / 8) };
    }
    case 'cupula': {
      const cuerpo = (d: number) => kit.M.sphere(1, 96).scale([r + d, r + d, alto + d]).trimByPlane([0, 0, 1], 0);
      return { cuerpo, zc: 0.4 * alto, radioCara: Math.min(0.8 * r, 0.42 * alto), arriba: cubierto ? HUNDIDO * alto : alto, radioArriba: 0.6 * r, huella: base };
    }
    case 'cono':
    case 'piramide': {
      // Acaba en una punta de 1 mm (una punta afilada no se imprime) o, si lleva algo encima, cortado.
      const punta = cubierto ? TRUNCADO : Math.min(0.5, 1 / ancho);
      const cuerpo = (d: number) => planta(kit, forma, ancho + 2 * d).extrude(alto + (cubierto ? 0 : d), 0, 0, Math.max(0.01, (punta * ancho + 2 * d) / (ancho + 2 * d)));
      return { cuerpo, zc: 0.36 * alto, radioCara: Math.min(0.6 * r, 0.38 * alto), arriba: alto, radioArriba: punta * r, huella: base };
    }
    default: {
      const g = !RETORCIBLES.has(forma) ? 0 : Math.min(giro, giroMaximo(piso));
      const cuerpo = (d: number) => {
        const p = base.offset(d, 'Round', 2, 32);
        return g ? conPuntos(kit, p).extrude(alto, Math.ceil(g / 2.5), g) : p.extrude(alto);
      };
      const dentro = DENTRO[forma] ?? 1;
      const cara = forma === 'estrella' ? 0.5 : forma === 'hexagono' ? 0.8 : Math.min(0.9, dentro);
      return { cuerpo, zc: alto / 2, radioCara: Math.min(cara * r, 0.47 * alto), arriba: alto, radioArriba: dentro * r, huella: base };
    }
  }
}

/** Reparte puntos cada 2 mm por el contorno: al retorcerlo, las caras se curvan sin arrugas. */
const conPuntos = (kit: Kit, cs: CrossSection): CrossSection => kit.CS.union(cs.toPolygons().map((c) => kit.poligono(c.flatMap((a, i): Vec2[] => {
  const b = c[(i + 1) % c.length];
  const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 2));
  return Array.from({ length: n }, (_, k): Vec2 => [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]);
}))));

/** Lo más lejos del centro que llega un perfil. */
const alcance = (cs: CrossSection) => Math.max(...cs.toPolygons().flat().map(([x, y]) => Math.hypot(x, y)));

export function apilar(kit: Kit, pisos: Piso[], giro: number): { solido: Manifold; pisos: PisoHecho[]; cortes: number[] } {
  const SOLAPE = 0.02;
  const partes: Manifold[] = [];
  const hechos: PisoHecho[] = [];
  const cortes: number[] = [];
  let z = 0, radioDebajo = Infinity;
  pisos.forEach((piso, i) => {
    const h = levantar(kit, piso, giro, i < pisos.length - 1);
    const z0 = i ? z - SOLAPE : 0;
    const cuerpo = (d: number) => h.cuerpo(d).translate([0, 0, z0]);
    partes.push(cuerpo(0));
    const lejos = alcance(h.huella);
    if (i && lejos > radioDebajo) {
      // Embudo: la huella baja a 45° hasta un punto del eje; lo que toca el suelo se corta.
      partes.push(kit.M.hull([kit.extruir(h.huella, SOLAPE / 2, z0), [0, 0, z0 - lejos]]).trimByPlane([0, 0, 1], 0));
    }
    hechos.push({ cuerpo, zc: z0 + h.zc, radioCara: h.radioCara });
    // Una pizca por encima de la junta: si el corte coincide con una cara, quedan flecos del otro color.
    if (i) cortes.push(z + SOLAPE / 2);
    z = z0 + h.arriba;
    radioDebajo = h.radioArriba;
  });
  return { solido: kit.M.union(partes), pisos: hechos, cortes };
}
