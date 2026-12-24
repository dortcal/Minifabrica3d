// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Peinados y gorros. Todo se apoya en la cabeza: los bordes son finos o bajan en cono a 45°. */
import type { Manifold } from 'manifold-3d';
import type { Vec2 } from '../tipos';
import { bola, cadena, elipsoide, torneado, suave, type CabezaHecha, type Partes, type Taller, type V3 } from './base';
import type { Gorro, Peinado } from './catalogo';

/**
 * Parte de la cabeza hinchada `d` mm que queda por encima de `z` (fracción de su media altura). El borde
 * de abajo se corta en cono a 45°, no en plano: así el pelo no deja un escalón colgando.
 */
function casquete(t: Taller, k: CabezaHecha, d: number, z: number): Manifold {
  const { kit } = t;
  const r = k.a + d, z0 = k.zc + z * k.c;
  const corte = torneado(t, [[0, z0 - r], [r, z0], [r, z0 + 4 * t.R]], (k.b + d) / r);
  return k.cuerpo(d).intersect(corte.add(kit.M.cube([6 * t.R, 6 * t.R, 4 * t.R], true).translate([0, 0, z0 + 2 * t.R])));
}

/** Quita el hueco de la cara: un prisma hacia delante con el contorno `borde` (fracciones de ancho y alto). */
function abrirCara(t: Taller, k: CabezaHecha, m: Manifold, borde: Vec2[], fondo = -0.12): Manifold {
  const p = t.kit.poligono(borde.map(([x, z]): Vec2 => [x * k.a, k.zc + z * k.c]));
  return m.subtract(p.extrude(300).rotate([90, 0, 0]).translate([0, fondo * k.b, 0]));
}

export function construirPeinado(t: Taller, id: Peinado, k: CabezaHecha, conGorro: boolean): Partes {
  if (id === 'ninguno') return {};
  const { kit, R } = t;
  const { M } = kit;
  const { a, b, c, zc } = k;
  const g = Math.min(1.8, Math.max(1.2, 0.08 * R));
  const flequillo: Vec2[] = [[-1.4, -2], [1.4, -2], [1.4, 0.05], [0.8, 0.22], [0.5, 0.5], [-0.1, 0.62], [-0.55, 0.42], [-0.82, 0.1], [-1.4, 0.05]];
  const recto: Vec2[] = [[-1.4, -2], [1.4, -2], [1.4, 0.05], [0.8, 0.12], [0.66, 0.46], [-0.66, 0.46], [-0.8, 0.12], [-1.4, 0.05]];
  // Con gorro, el flequillo baja hasta debajo del borde para no dejar un hueco cerrado en la frente.
  const base = (borde: Vec2[], z = -0.42) => abrirCara(t, k, casquete(t, k, g, z), conGorro ? borde.map(([x, y]): Vec2 => [x, Math.min(y, 0.36)]) : borde);
  switch (id) {
    case 'corto': return { detalle: [base(flequillo)] };
    case 'pincho': {
      const pinchos: Manifold[] = [];
      if (!conGorro) {
        for (const [grados, alto, n] of [[90, 0.62, 1], [58, 0.55, 6], [28, 0.42, 9]] as const) {
          for (let i = 0; i < n; i++) {
            const giro = (i / n) * 2 * Math.PI + (n === 9 ? 0.2 : 0);
            const w = (grados * Math.PI) / 180;
            const u: V3 = [Math.cos(w) * Math.cos(giro), Math.cos(w) * Math.sin(giro), Math.sin(w)];
            if (n === 9 && u[1] < -0.35) continue; // la cara queda libre
            const pie: V3 = [u[0] * a * 0.86, u[1] * b * 0.86, zc + u[2] * c * 0.86];
            // La punta sube siempre a más de 50°.
            const e = Math.max(w, 0.95);
            const punta: V3 = [pie[0] + (Math.cos(e) * Math.cos(giro)) * alto * R, pie[1] + (Math.cos(e) * Math.sin(giro)) * alto * R, pie[2] + Math.sin(e) * alto * R + 0.08 * R];
            pinchos.push(M.hull([elipsoide(t, pie, [0.27 * R, 0.27 * R, 0.27 * R], 20), elipsoide(t, punta, [0.05 * R, 0.05 * R, 0.05 * R], 12)]));
          }
        }
      }
      return { detalle: [base(recto), ...pinchos] };
    }
    case 'rizado': {
      const rizos: Manifold[] = [];
      const n = 64, oro = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < n; i++) {
        const z = 1 - (2 * (i + 0.5)) / n;
        const w = i * oro, r = Math.sqrt(1 - z * z);
        const [x, y] = [r * Math.cos(w), r * Math.sin(w)];
        if (z < -0.15 || (y < -0.1 && z < 0.56) || (conGorro && z > 0.35)) continue;
        rizos.push(bola(t, [0.96 * x * a, 0.96 * y * b, zc + 0.96 * z * c], 0.27 * R, [x, y], 0.3 * R, 20));
      }
      return { detalle: [base(recto, -0.3), ...rizos] };
    }
    case 'largo': {
      // Melena: baja por detrás y a los lados y se va cerrando hasta apoyarse en los hombros.
      const lado: Vec2[] = [[0.16 * t.H, zc - 1.3 * R], [0.9 * a, zc - 0.75 * R], [1.02 * a + g, zc - 0.2 * R], [1.0 * a + g, zc + 0.12 * R], [0.7 * a, zc + 0.5 * R]];
      const melena = torneado(t, lado, (b + g) / (a + g)).trimByPlane([0, 1, 0], -0.12 * b);
      return { detalle: [base(flequillo), melena] };
    }
    case 'coletas': {
      const coleta = bola(t, [1.12 * a, 0.12 * b, zc + 0.42 * c], [0.3 * R, 0.27 * R, 0.36 * R], [1, 0], 0.8 * R);
      return { detalle: [base(recto), coleta, coleta.mirror([1, 0, 0])] };
    }
    case 'afro': {
      if (conGorro) return { detalle: [base(recto)] };
      // Centrado hacia atrás: por delante nace de la frente y no cuelga nada sobre la cara.
      const centro: V3 = [0, 0.3 * b, zc + 0.32 * c];
      return { detalle: [base(recto), abrirCara(t, k, M.hull([elipsoide(t, centro, [1.24 * R, 1.02 * R, 1.1 * R], 64), [0, 0.3 * b, zc + 0.32 * c - 1.72 * R]]), recto, -0.3)] };
    }
    case 'trenzas': {
      const nudos = [[0.98, -0.12, 0.19], [1.0, -0.46, 0.18], [0.97, -0.78, 0.16]].map(([x, z, r]) => bola(t, [x * a, -0.05 * b, zc + z * c], r * R, [1, 0], 0.95 * R, 24));
      const lazo = bola(t, [0.94 * a, -0.05 * b, zc - 1.02 * c], 0.11 * R, [1, 0], 0.7 * R, 20);
      const trenza = M.union([...nudos, lazo]);
      return { detalle: [base(flequillo), trenza, trenza.mirror([1, 0, 0])] };
    }
    case 'mono': return { detalle: [base(flequillo), ...(conGorro ? [] : [bola(t, [0, 0.12 * b, zc + 1.2 * c], 0.38 * R, [0, 1], 0.5 * R)])] };
    case 'cresta': {
      if (conGorro) return { detalle: [base(recto)] };
      const g2 = Math.max(3, 0.28 * R);
      const pts: Vec2[] = [];
      for (let i = 0; i <= 12; i++) {
        const w = ((40 + (110 * i) / 12) * Math.PI) / 180;
        const r = i % 2 ? 1.5 : 1.18;
        pts.push([-Math.cos(w) * b * r, zc + Math.sin(w) * c * r]);
      }
      const aleta = kit.poligono([[0, zc], ...pts]).offset(-0.02 * R, 'Round', 2, 16).offset(0.02 * R, 'Round', 2, 16);
      return { detalle: [aleta.extrude(g2).translate([0, 0, -g2 / 2]).rotate([90, 0, 0]).rotate([0, 0, 90])] };
    }
  }
}

export function construirGorro(t: Taller, id: Gorro, k: CabezaHecha): Partes {
  if (id === 'ninguno') return {};
  const { kit, R } = t;
  const { M } = kit;
  const { a, b, c, zc } = k;
  const ky = (b + 0.06 * R) / (a + 0.06 * R);
  const g = Math.min(2.4, Math.max(1.6, 0.1 * R));
  const z = (f: number) => zc + f * c;
  /** Ala del sombrero: por debajo es un cono a 45° que se mete en la cabeza. */
  const ala = (r: number, z0: number): Vec2[] => [[0, z0 - r], [r, z0], [r, z0 + 0.1 * R]];
  switch (id) {
    case 'gorra': {
      const visera = kit.CS.circle(1, 48).scale([0.66 * a, 0.62 * b]).extrude(0.1 * R).translate([0, 0.98 * b, z(0.3)]);
      return {
        detalle: [casquete(t, k, g, 0.28), M.hull([visera, [0, 0.35 * b, z(0.3) - 1.2 * b]])],
        encima: [elipsoide(t, [0, 0, zc + c + g], [0.12 * R, 0.12 * R, 0.09 * R], 24)],
      };
    }
    case 'corona': {
      const [z0, z1] = [z(0.42), z(0.42) + 0.62 * R];
      const [r0, r1] = [0.88 * a, 1.02 * a];
      const aro = torneado(t, [[r0, z0], [r1, z1]], ky).subtract(torneado(t, [[r0 - g - 0.4, z0 + 0.02], [r1 - g - 0.4, z1 + 1]], ky));
      const cortes: Manifold[] = [], bolas: Manifold[] = [];
      const n = 7;
      for (let i = 0; i < n; i++) {
        const giro = (360 * i) / n - 90;
        // Muesca en V entre dos puntas.
        const v = kit.poligono([[-0.4 * R, z1 + 0.05], [0.4 * R, z1 + 0.05], [0, z0 + 0.24 * R]]);
        cortes.push(v.extrude(3 * R).rotate([90, 0, 0]).rotate([0, 0, giro + 90 + 180 / n]));
        const w = (giro * Math.PI) / 180;
        bolas.push(elipsoide(t, [Math.cos(w) * (r1 - g / 2), Math.sin(w) * (r1 - g / 2) * ky, z1], [0.1 * R, 0.1 * R, 0.1 * R], 20));
      }
      return { detalle: [aro.subtract(M.union(cortes)), ...bolas] };
    }
    case 'mago': {
      const z0 = z(0.5), r = 1.16 * a;
      const cono = cadena(t, [
        [[0, 0, z0 + 0.1 * R], 0.66 * R], [[0, 0, z0 + 0.75 * R], 0.42 * R], [[0.06 * R, 0.03 * R, z0 + 1.25 * R], 0.24 * R], [[0.28 * R, 0.08 * R, z0 + 1.68 * R], 0.09 * R],
      ], 40);
      const copa = (d: number) => cadena(t, [[[0, 0, z0 + 0.1 * R], 0.66 * R + d], [[0, 0, z0 + 0.75 * R], 0.42 * R + d]], 40);
      const estrella = (x: number, h: number, s: number) => kit.icono('estrella', s * R).translate([x * R, z0 + h * R]);
      const estrellas = kit.CS.union([estrella(-0.16, 0.42, 0.4), estrella(0.22, 0.72, 0.26)]);
      return {
        detalle: [torneado(t, ala(r, z0), ky), cono],
        encima: [kit.parcheDePie(estrellas, copa(0.8 * t.relieve), copa(-0.8))],
      };
    }
    case 'chistera': {
      const z0 = z(0.5), r = 0.7 * a;
      return {
        detalle: [torneado(t, ala(1.16 * a, z0), ky), torneado(t, [[r, z0], [r * 0.97, z0 + 0.5 * R], [1.07 * r, z0 + 1.08 * R], [1.03 * r, z0 + 1.12 * R]], ky)],
        encima: [torneado(t, [[r + 0.05 * R, z0 + 0.1 * R], [r + 0.05 * R, z0 + 0.32 * R]], ky)],
      };
    }
    case 'casco': {
      const g2 = Math.max(2.4, 0.17 * R);
      const [w, h] = [0.8 * a, 0.68 * c], zv = zc - 0.08 * c;
      const cristal = (f: number) => kit.CS.circle(f, 64).scale([w, h]);
      // La ventana se abre hacia fuera a 45° para que el borde de arriba no quede colgando.
      const largo = 0.6 * R + 2 * g2;
      const ventana = kit.M.union([
        cristal(1).extrude(0.72 * b),
        cristal(1).extrude(largo, 0, 0, [1 + largo / w, 1 + largo / h]).translate([0, 0, 0.72 * b]),
      ]).rotate([90, 0, 0]).translate([0, 0, zv]);
      const casco = k.cuerpo(g2).subtract(ventana);
      const marco = kit.parcheDePie(cristal(1.3).subtract(cristal(0.9)).translate([0, zv]), k.cuerpo(g2 + 0.7 * t.relieve), k.cuerpo(-0.6)).subtract(ventana);
      const auricular = bola(t, [a + g2, 0, zc], [0.16 * R, 0.3 * R, 0.3 * R], [1, 0], 0.7 * R);
      const x = 0.55 * a, palo = Math.max(1.4, 0.07 * R);
      return {
        detalle: [casco, auricular, auricular.mirror([1, 0, 0]), cadena(t, [[[x, 0.2 * b, z(0.7)], palo], [[x, 0.2 * b, z(1.45)], palo]])],
        encima: [marco, bola(t, [x, 0.2 * b, z(1.45)], 0.14 * R, [1, 0], 0.18 * R)],
      };
    }
    case 'vikingo': {
      const cuerno = cadena(t, [
        [[0.72 * a, 0, z(0.55)], 0.24 * R], [[1.06 * a, 0, z(0.95)], 0.2 * R], [[1.2 * a, 0, z(1.3)], 0.13 * R], [[1.16 * a, 0, z(1.65)], 0.05 * R],
      ]);
      const banda = casquete(t, k, g + Math.min(1.4, 0.07 * R), 0.3).trimByPlane([0, 0, -1], -z(0.52));
      return { detalle: [casquete(t, k, g, 0.3), banda], encima: [cuerno, cuerno.mirror([1, 0, 0])] };
    }
    case 'navidad': {
      const z0 = z(0.42);
      const punta: V3 = [0.78 * R, 0, z0 + 1.42 * R];
      const cono = cadena(t, [[[0, 0, z0 + 0.05 * R], 0.8 * R], [[0.06 * R, 0, z0 + 0.7 * R], 0.5 * R], [[0.32 * R, 0, z0 + 1.12 * R], 0.28 * R], [punta, 0.1 * R]], 40);
      const tubo = 0.17 * R, r = 0.93 * a;
      const borde: Vec2[] = [[0, z0 - r - tubo * 0.41]];
      for (let i = 0; i <= 10; i++) { const w = (-45 + 13.5 * i) * (Math.PI / 180); borde.push([r + tubo * Math.cos(w), z0 + tubo * Math.sin(w)]); }
      return { detalle: [cono], encima: [torneado(t, borde, ky), bola(t, punta, 0.2 * R, [1, 0], 0.5 * R)] };
    }
    case 'birrete': {
      const l = 1.7 * R, z1 = zc + 1.12 * c;
      const tabla = M.cube([l, l, 0.12 * R], true).rotate([0, 0, 45]).translate([0, 0, z1]);
      const borla = Math.max(1.4, 0.08 * R);
      return {
        detalle: [casquete(t, k, g, 0.4), M.hull([tabla, [0, 0, z1 - 0.06 * R - l * Math.SQRT1_2]])],
        encima: [
          elipsoide(t, [0, 0, z1 + 0.08 * R], [0.13 * R, 0.13 * R, 0.1 * R], 24),
          cadena(t, [[[0, 0, z1 + 0.07 * R], borla], [[0.72 * R, -0.3 * R, z1 + 0.07 * R], borla], [[0.86 * R, -0.24 * R, z1 + 0.07 * R], 1.7 * borla]], 16),
        ],
      };
    }
    case 'lana': {
      const vuelta = casquete(t, k, g + Math.min(1.6, 0.08 * R), 0.44).trimByPlane([0, 0, -1], -z(0.68));
      return { detalle: [casquete(t, k, g, 0.44), vuelta], encima: [elipsoide(t, [0, 0, zc + c + g + 0.1 * R], [0.26 * R, 0.26 * R, 0.24 * R], 32)] };
    }
    case 'auriculares': {
      const fuera = 1.0 * a + 0.16 * R, alto = c + 0.16 * R, grueso = Math.max(2, 0.15 * R);
      const arcoDe = (d: number) => kit.CS.circle(1, 72).scale([fuera - d, alto - d]);
      const diadema = kit.placaDePie(arcoDe(0).subtract(arcoDe(grueso)).translate([0, zc]), 0.3 * R).trimByPlane([0, 0, 1], zc);
      const casco = bola(t, [a + 0.06 * R, 0, zc - 0.02 * R], [0.2 * R, 0.32 * R, 0.32 * R], [1, 0], 0.8 * R);
      return { detalle: [diadema, casco, casco.mirror([1, 0, 0])] };
    }
    case 'pirata': {
      // Sombrero de dos picos: sale de la cabeza en diagonal y se curva hasta la punta de arriba.
      const [z0, fondo] = [z(0.36), 1.06 * b];
      const h = (x: number, y: number): Vec2 => [x * a, z0 + y * R];
      const copa = suave([h(1.28, 0.62), h(1.26, 0.8), h(0.9, 0.92), h(0.5, 1.22), h(0, 1.42), h(-0.5, 1.22), h(-0.9, 0.92), h(-1.26, 0.8), h(-1.28, 0.62)]);
      const perfil = kit.poligono([h(-0.72, 0), h(0.72, 0), ...copa]).offset(0.05 * R, 'Round', 2, 24);
      const craneo = kit.CS.union([kit.circulo(0.24 * R, 0, 0), kit.rectanguloRedondeado(0.26 * R, 0.2 * R, 0.03 * R).translate([0, -0.24 * R])])
        .subtract(kit.CS.union([kit.circulo(0.07 * R, -0.1 * R, -0.02 * R), kit.circulo(0.07 * R, 0.1 * R, -0.02 * R)])).translate([0, z0 + 0.82 * R]);
      return {
        detalle: [casquete(t, k, g, 0.3), kit.placaDePie(perfil, fondo)],
        encima: [craneo.extrude(t.relieve + 0.8).rotate([90, 0, 0]).translate([0, -fondo / 2 + 0.8, 0])],
      };
    }
    case 'vaquero': {
      const z0 = z(0.54), r = 0.7 * a;
      return {
        detalle: [torneado(t, ala(1.2 * a, z0), ky), torneado(t, [[r, z0], [r * 0.96, z0 + 0.5 * R], [r * 0.84, z0 + 0.78 * R], [r * 0.6, z0 + 0.86 * R], [0, z0 + 0.7 * R]], ky)],
        encima: [torneado(t, [[r + 0.04 * R, z0 + 0.1 * R], [r + 0.03 * R, z0 + 0.27 * R]], ky)],
      };
    }
    case 'chef': {
      const z0 = z(0.45), r = 0.76 * a;
// Copa hinchada: se abre a 45° desde la banda y se cierra en redondo.
      const lado: Vec2[] = [[r, z0 - 0.2 * R], [r, z0 + 0.36 * R], [1.12 * a, z0 + 0.8 * R]];
      for (let w = 0; w <= 90; w += 10) lado.push([1.12 * a * Math.cos((w * Math.PI) / 180), z0 + (0.92 + 0.5 * Math.sin((w * Math.PI) / 180)) * R]);
      return { detalle: [torneado(t, lado, ky)] };
    }
    case 'ninja': {
      const g2 = Math.min(1.7, Math.max(1.3, 0.075 * R));
      const rendija = kit.rectanguloRedondeado(1.62 * a, 0.62 * R, 0.26 * R).translate([0, zc + 0.13 * R]).extrude(300).rotate([90, 0, 0]);
      const nudo = bola(t, [0, b + 0.05 * R, zc + 0.12 * R], [0.2 * R, 0.13 * R, 0.13 * R], [0, 1], 0.4 * R);
      return { detalle: [k.cuerpo(g2).subtract(rendija), nudo] };
    }
    case 'lazo': {
      const lado = M.hull([elipsoide(t, [0.05 * R, 0, zc + c], [0.1 * R, 0.1 * R, 0.1 * R], 16), bola(t, [0.46 * R, 0, zc + c + 0.2 * R], [0.17 * R, 0.16 * R, 0.27 * R], [1, 0], 0.7 * R)]);
      return { detalle: [lado, lado.mirror([1, 0, 0])], encima: [bola(t, [0, 0, zc + c + 0.13 * R], [0.14 * R, 0.21 * R, 0.17 * R], [0, 1], 0.3 * R)] };
    }
  }
}
