// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Cuerpo, brazos, espalda y lo que llevan en las manos. */
import type { CrossSection, Manifold } from 'manifold-3d';
import type { Vec2 } from '../tipos';
import { bola, cadena, elipsoide, prismaInclinado, suave, torneado, type Partes, type Taller, type V3 } from './base';
import type { Brazos, Cuerpo, Espalda } from './catalogo';

/** Contorno de cada cuerpo ([radio, z] en fracciones de la altura). */
const CONTORNO: Record<Exclude<Cuerpo, 'robot'>, Vec2[]> = {
  normal: [[0.165, 0.12], [0.178, 0.2], [0.176, 0.3], [0.166, 0.41], [0.152, 0.5], [0.12, 0.58]],
  barriga: [[0.172, 0.1], [0.206, 0.19], [0.218, 0.27], [0.202, 0.39], [0.166, 0.5], [0.12, 0.58]],
  vestido: [[0.268, 0], [0.262, 0.03], [0.216, 0.17], [0.18, 0.31], [0.166, 0.42], [0.152, 0.5], [0.12, 0.58]],
};

export interface CuerpoHecho extends Partes {
  /** Tronco hinchado o encogido `d` mm, para dibujar en el pecho. */
  tronco: (d: number) => Manifold;
  /** Fondo del cuerpo a la altura `z` (fracciones de la altura). */
  fondo: (z: number) => number;
  /** Lo que se abre la capa para tapar las esquinas del cuerpo (fracción de la altura). */
  esquinas: number;
  /** Zona plana del pecho: centro y tamaño del dibujo (mm). */
  pecho: { z: number; ancho: number; alto: number };
}

export function construirCuerpo(t: Taller, id: Cuerpo): CuerpoHecho {
  const { kit, H } = t;
  const { M } = kit;
  const KY = id === 'vestido' ? 0.9 : 0.86;
  const zapato = (x: number, y: number, r: V3) => elipsoide(t, [x * H, y * H, 0], [r[0] * H, r[1] * H, r[2] * H], 40).trimByPlane([0, 0, 1], 0);
  // Hueco entre las piernas, acabado en punta: se imprime sin soportes.
  const w = 0.024 * H;
  const entrepierna = kit.placaDePie(kit.poligono([[-w, -1], [w, -1], [w, 0.075 * H], [0, 0.075 * H + 1.3 * w], [-w, 0.075 * H]]), H);
  const separar = (partes: Manifold[]) => M.union(partes).subtract(entrepierna);

  if (id === 'robot') {
    const [ax, ay, q] = [0.18, 0.13, 0.035];
    const caja = (d: number) => {
      const p = kit.rectanguloRedondeado(2 * ax * H + 2 * d, 2 * ay * H + 2 * d, q * H + d);
      const arriba = kit.rectanguloRedondeado(2 * (ax - 0.05) * H + 2 * d, 2 * (ay - 0.03) * H + 2 * d, q * H + d);
      return M.hull([kit.extruir(p, 0.33 * H, 0.17 * H), kit.extruir(arriba, 0.01, 0.56 * H + d)]);
    };
    const pierna = (x: number) => M.hull([kit.extruir(kit.rectanguloRedondeado(0.144 * H, 0.18 * H, 0.02 * H).translate([x * H, 0]), 0.12 * H)]);
    const cadera = M.hull([kit.extruir(kit.rectanguloRedondeado(0.32 * H, 0.18 * H, 0.025 * H), 0.03 * H, 0.09 * H), kit.extruir(kit.rectanguloRedondeado(2 * ax * H, 2 * ay * H, q * H), 0.01, 0.175 * H)]);
    const pie = (x: number) => M.hull([
      kit.extruir(kit.rectanguloRedondeado(0.155 * H, 0.26 * H, 0.02 * H).translate([x * H, -0.03 * H]), 0.05 * H),
      kit.extruir(kit.rectanguloRedondeado(0.14 * H, 0.18 * H, 0.02 * H).translate([x * H, 0]), 0.085 * H)]);
    return {
      figura: [separar([caja(0), pierna(-0.095), pierna(0.095), cadera])], detalle: [separar([pie(-0.095), pie(0.095)])],
      tronco: caja, fondo: () => ay, esquinas: 0.035, pecho: { z: 0.345 * H, ancho: 0.27 * H, alto: 0.21 * H },
    };
  }

  const lado = suave(CONTORNO[id]);
  const tronco = (d: number) => torneado(t, lado.map(([r, z]): Vec2 => [r * H + d, z * H]), (0.17 * H * KY + d) / (0.17 * H + d));
  const fondo = (z: number) => {
    const i = Math.max(1, lado.findIndex((p) => p[1] >= z));
    return lado[i][0] * KY;
  };
  const pecho = { z: 0.33 * H, ancho: 0.21 * H, alto: 0.2 * H };
  if (id === 'vestido') {
    // Un ribete en el bajo y las puntas de los zapatos asomando.
    const bajo = torneado(t, [[0.282 * H, 0], [0.276 * H, 0.03 * H], [0.262 * H, 0.05 * H]], KY);
    return { figura: [tronco(0)], detalle: [bajo, zapato(-0.09, -0.225, [0.07, 0.075, 0.06]), zapato(0.09, -0.225, [0.07, 0.075, 0.06])], tronco, fondo, esquinas: 0, pecho };
  }
  const x = id === 'barriga' ? 0.1 : 0.092, r = id === 'barriga' ? 0.088 : 0.08;
  const dos = kit.CS.union([kit.circulo(r * H, -x * H), kit.circulo(r * H, x * H)]);
  const [rt, zt] = lado.find((p) => p[1] >= 0.2)!;
  const cadera = M.hull([kit.extruir(kit.CS.hull([dos]), 0.01, 0.105 * H), kit.extruir(kit.circulo(rt * H).scale([1, KY]), 0.01, zt * H)]);
  const tronco2 = tronco(0).trimByPlane([0, 0, 1], zt * H);
  return {
    figura: [separar([tronco2, cadera, kit.extruir(kit.CS.hull([dos]), 0.11 * H)])],
    detalle: [separar([zapato(-x, -0.04, [0.083, 0.128, 0.075]), zapato(x, -0.04, [0.083, 0.128, 0.075])])],
    tronco, fondo, esquinas: 0, pecho,
  };
}

/** Lo que sujeta con las dos manos: la silueta que se ve de frente y el dibujo que lleva encima. */
export interface Objeto { silueta: CrossSection; dibujo: CrossSection }

export function construirBrazos(t: Taller, id: Brazos, k: CuerpoHecho, objeto: Objeto | null): Partes {
  const { kit, H } = t;
  const r = 0.05 * H, rm = 0.058 * H;
  const hombro: V3 = [0.135 * H, 0, 0.485 * H];
  const abajo = () => {
    const mano: V3 = [0.222 * H, -0.03 * H, 0.3 * H];
    return kit.M.union([kit.M.hull([elipsoide(t, hombro, [r, r, r], 28), bola(t, mano, r, [1, 0], 0.13 * H)]), bola(t, mano, rm, [1, 0], 0.13 * H)]);
  };
  const arriba = () => {
    const mano: V3 = [0.36 * H, -0.02 * H, 0.665 * H];
    const h: V3 = [0.13 * H, 0, 0.43 * H];
    return kit.M.union([kit.M.hull([elipsoide(t, h, [r, r, r], 28), elipsoide(t, mano, [r, r, r], 28)]), bola(t, mano, rm, [1, 0], 0.12 * H)]);
  };
  const espejo = (m: Manifold) => m.mirror([1, 0, 0]);
  switch (id) {
    case 'abajo': return { figura: [abajo(), espejo(abajo())] };
    case 'arriba': return { figura: [arriba(), espejo(arriba())] };
    case 'saludo': return { figura: [arriba(), espejo(abajo())] };
    case 'sujeta': {
      const caja = objeto?.silueta.bounds();
      const ancho = caja ? Math.min((caja.max[0] - caja.min[0]) / 2, 0.19 * H) : 0.1 * H;
      const zo = 0.345 * H, g = Math.max(2.4, 0.045 * H);
      const yo = -(Math.max(k.fondo(0.25), k.fondo(0.345)) * H + g);
      const mano: V3 = [ancho, yo + 0.4 * g, zo];
      const brazo = kit.M.union([
        kit.M.hull([elipsoide(t, hombro, [r, r, r], 28), bola(t, [Math.max(0.17 * H, ancho), -0.09 * H, 0.36 * H], r, [1, -1], 0.13 * H)]),
        kit.M.hull([bola(t, [Math.max(0.17 * H, ancho), -0.09 * H, 0.36 * H], r, [1, -1], 0.13 * H), bola(t, mano, 0.9 * rm, [1, -1], 0.16 * H)]),
      ]);
      const partes: Partes = { figura: [brazo, espejo(brazo)] };
      if (objeto) {
        const s = objeto.silueta.translate([0, zo]);
        // La silueta entra en diagonal hasta el cuerpo; el dibujo sobresale por delante.
        // Se para antes de asomar entre las piernas.
        const y1 = yo - 0.3 * rm;
        partes.figura!.push(prismaInclinado(s, y1, -y1 - 0.125 * H, true, Math.min(1, (0.1 * H) / ancho)).trimByPlane([0, 0, 1], 0.085 * H));
        if (!objeto.dibujo.isEmpty()) {
          const d = t.relieve + 0.6;
          partes.detalle = [objeto.dibujo.translate([0, zo]).extrude(d).rotate([90, 0, 0]).translate([0, y1 + 0.6, 0])];
        }
      }
      return partes;
    }
  }
}

export function construirEspalda(t: Taller, id: Espalda, k: CuerpoHecho): Partes {
  const { kit, H } = t;
  const { M } = kit;
  switch (id) {
    case 'nada': return {};
    case 'capa': {
      // Media campana detrás del cuerpo, desde los hombros hasta el suelo.
      const lado = suave([[0.285, 0], [0.265, 0.1], [0.225, 0.28], [0.19, 0.42], [0.172, 0.5], [0.13, 0.585]]).map(([r, z]): Vec2 => [(r + k.esquinas) * H, z * H]);
      const capa = torneado(t, lado, 0.98).trimByPlane([0, 1, 0], 0.05 * H);
      const cuello = torneado(t, [[0.12 * H, 0.47 * H], [0.18 * H, 0.5 * H], [0.185 * H, 0.525 * H], [0.14 * H, 0.56 * H]], 0.95);
      return { detalle: [capa, cuello] };
    }
    case 'alas': {
      const ala = kit.poligono(suave([[0, 0.2], [0.2, 0.36], [0.33, 0.47], [0.385, 0.6], [0.37, 0.72], [0.31, 0.75], [0.2, 0.62], [0, 0.46]], 5).map(([x, z]): Vec2 => [x * H, z * H]));
      const agujeros = kit.CS.union([kit.circulo(0.042 * H, 0.31 * H, 0.6 * H), kit.circulo(0.03 * H, 0.25 * H, 0.47 * H)]);
      const g = Math.max(2.6, 0.045 * H);
      const y = k.fondo(0.33) * H - 0.02 * H;
      const placa = (p: CrossSection, g2: number, y0: number) => p.extrude(g2).rotate([90, 0, 0]).translate([0, y0 + g2, 0]);
      const una = placa(ala, g, y), lunar = placa(agujeros, g + 2 * 0.8, y - 0.8);
      return { detalle: [una, una.mirror([1, 0, 0])], encima: [lunar, lunar.mirror([1, 0, 0])] };
    }
    case 'mochila': {
      const p = kit.rectanguloRedondeado(0.24 * H, 0.24 * H, 0.05 * H);
      const bolsillo = kit.rectanguloRedondeado(0.16 * H, 0.09 * H, 0.025 * H).translate([0, -0.04 * H]);
      const [y0, y1] = [k.fondo(0.33) * H, (k.fondo(0.33) + 0.075) * H];
      const caja = prismaInclinado(p.translate([0, 0.37 * H]), y1, y1 - y0 + 0.11 * H, false);
      return { detalle: [caja], encima: [prismaInclinado(bolsillo.translate([0, 0.37 * H]), y1 + 0.03 * H, 0.06 * H, false)] };
    }
    case 'cola': {
      // Baja del cuerpo al suelo, se apoya y levanta la punta hacia un lado.
      const c = cadena(t, [
        [[0, 0.08 * H, 0.17 * H], 0.09 * H], [[0, 0.17 * H, 0.09 * H], 0.075 * H], [[0.03 * H, 0.225 * H, 0.035 * H], 0.055 * H],
        [[0.11 * H, 0.255 * H, 0.03 * H], 0.045 * H], [[0.18 * H, 0.225 * H, 0.05 * H], 0.036 * H], [[0.215 * H, 0.18 * H, 0.1 * H], 0.028 * H],
      ]);
      // Relleno bajo la cola para que no cuelgue.
      const pie = M.hull([elipsoide(t, [0, 0.17 * H, 0.08 * H], [0.06 * H, 0.06 * H, 0.06 * H], 24), kit.extruir(kit.circulo(0.05 * H, 0, 0.14 * H), 0.01)]);
      return { figura: [c.add(pie).trimByPlane([0, 0, 1], 0)] };
    }
  }
}
