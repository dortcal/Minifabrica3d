// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Cabeza, orejas y cara. */
import type { CrossSection, Manifold } from 'manifold-3d';
import type { Vec2 } from '../tipos';
import { arco, bola, cadena, elipsoide, linea, suave, type CabezaHecha, type Partes, type Taller, type V3 } from './base';
import type { Boca, Cabeza, Nariz, Ojos, Orejas } from './catalogo';

export function construirCabeza(t: Taller, id: Cabeza): CabezaHecha {
  const { kit: { M }, R, H } = t;
  /** Elipsoide con barbilla en punta: por debajo de los 45° baja en cono hasta el cuello. */
  const conBarbilla = (a: number, b: number, c: number): CabezaHecha => {
    const zc = H - c;
    return { a, b, c, zc, cuerpo: (d) => M.hull([
      M.sphere(1, 72).scale([a + d, b + d, c + d]).translate([0, 0, zc]), [0, 0, zc - Math.hypot(a, c) - d * Math.SQRT2],
    ]) };
  };
  switch (id) {
    case 'redonda': return conBarbilla(R, 0.94 * R, 0.9 * R);
    case 'alargada': return conBarbilla(0.86 * R, 0.86 * R, 0.98 * R);
    case 'ancha': return conBarbilla(1.14 * R, 0.96 * R, 0.8 * R);
    case 'marciana': {
      const [a, b, c] = [1.06 * R, 0.92 * R, 0.92 * R];
      const zc = H - c;
      return { a, b, c, zc, cuerpo: (d) => M.hull([
        M.sphere(1, 72).scale([a + d, b + d, 0.7 * R + d]).translate([0, 0, H - 0.7 * R]),
        M.sphere(0.3 * R + d, 48).translate([0, -0.12 * R, zc - 0.72 * R]), [0, 0, zc - 1.25 * R - d],
      ]) };
    }
    case 'cuadrada': {
      const [a, b, c, q] = [0.92 * R, 0.76 * R, 0.8 * R, 0.24 * R];
      const zc = H - c;
      const esquina = M.sphere(1, 32);
      return { a, b, c, zc, cuerpo: (d) => {
        const bolas: (Manifold | V3)[] = [];
        for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-0.72 * c, c - q]) {
          bolas.push(esquina.scale([q + d, q + d, q + d]).translate([x * (a - q), y * (b - q), zc + z]));
        }
        // Desde las esquinas de abajo, pirámide a 45° hasta el cuello.
        bolas.push([0, 0, zc - 0.72 * c - Math.hypot(a - q, b - q) - (q + d) * Math.SQRT2]);
        return M.hull(bolas);
      } };
    }
  }
}

/** Repite una pieza a los dos lados. */
const par = (m: Manifold): Manifold[] => [m, m.mirror([1, 0, 0])];

export function construirOrejas(t: Taller, id: Orejas, k: CabezaHecha): Partes {
  const { kit, R } = t;
  const { M } = kit;
  const { a, b, c, zc } = k;
  const p = (x: number, y: number, z: number): V3 => [x * a, y * b, zc + z * c];
  switch (id) {
    case 'ninguna': return {};
    case 'persona': return { figura: par(bola(t, p(0.98, 0.05, -0.08), [0.17 * R, 0.13 * R, 0.22 * R], [1, 0], 0.7 * R)) };
    case 'gato': {
      // Triángulos gruesos y redondeados; el interior, del segundo color.
      const oreja = (r: number, y: number, m: number) => M.hull([
        elipsoide(t, p(0.3, y, 0.62), [r, r, r], 20), elipsoide(t, p(0.86, y, 0.3), [r, r, r], 20),
        elipsoide(t, [0.74 * a, y * b, zc + 1.34 * c - m], [0.6 * r, 0.6 * r, 0.6 * r], 20),
      ]);
      const cuerpo = oreja(0.13 * R, 0, 0);
      const dentro = kit.parcheDePie(
        kit.poligono([[0.42 * a, zc + 0.6 * c], [0.84 * a, zc + 0.36 * c], [0.735 * a, zc + 1.17 * c]]),
        oreja(0.13 * R + 0.5 * t.relieve, 0, 0), oreja(0.13 * R - t.relieve, 0, 0));
      return { figura: par(cuerpo), detalle: par(dentro) };
    }
    case 'oso': {
      const [x, z, r] = [0.72 * a, zc + 0.78 * c, 0.33 * R];
      const oreja = (d: number) => bola(t, [x, 0, z], [r + d, 0.17 * R + d, r + d], [1, 0], 0.8 * R);
      const dentro = kit.parcheDePie(kit.circulo(0.6 * r, x + 0.05 * R, z + 0.06 * R), oreja(0.6 * t.relieve), oreja(-t.relieve));
      return { figura: par(oreja(0)), detalle: par(dentro) };
    }
    case 'conejo': {
      const oreja = (d: number) => M.hull([
        elipsoide(t, p(0.3, 0.05, 0.6), [0.17 * R + d, 0.13 * R + d, 0.2 * R + d], 32),
        elipsoide(t, [0.42 * a, 0.05 * b, zc + 1.35 * c], [0.23 * R + d, 0.14 * R + d, 0.3 * R + d], 32),
        elipsoide(t, [0.46 * a, 0.05 * b, zc + 1.85 * c], [0.13 * R + d, 0.1 * R + d, 0.16 * R + d], 32),
      ]);
      const dentro = kit.CS.hull([kit.circulo(0.07 * R, 0.34 * a, zc + 0.8 * c), kit.circulo(0.13 * R, 0.42 * a, zc + 1.33 * c), kit.circulo(0.06 * R, 0.455 * a, zc + 1.78 * c)]);
      return { figura: par(oreja(0)), detalle: par(kit.parcheDePie(dentro, oreja(0.6 * t.relieve), oreja(-t.relieve))) };
    }
    case 'antenas': {
      const palo = Math.max(1.5, 0.075 * R), r = 0.17 * R;
      const punta: V3 = [0.62 * a, 0, zc + 1.5 * c];
      return {
        figura: par(cadena(t, [[p(0.3, 0, 0.6), palo], [[0.42 * a, 0, zc + 1.12 * c], palo], [punta, palo]])),
        detalle: par(bola(t, punta, r, [1, 0], 0.2 * R)),
      };
    }
    case 'cuernos': return { detalle: par(cadena(t, [
      [p(0.5, 0, 0.55), 0.24 * R], [[0.78 * a, 0, zc + 0.98 * c], 0.18 * R], [[0.9 * a, 0, zc + 1.28 * c], 0.11 * R], [[0.86 * a, 0, zc + 1.52 * c], 0.05 * R],
    ])) };
    case 'cresta': {
      // Placas de dinosaurio por el centro, de la frente a la nuca. Las de atrás apuntan hacia arriba.
      const g = Math.max(2.4, 0.16 * R);
      const placas: Manifold[] = [];
      for (const [ang, alto] of [[62, 0.3], [90, 0.42], [120, 0.42], [150, 0.34]]) {
        const w = (ang * Math.PI) / 180;
        const en = (g2: number, f: number): V3 => [0, -Math.cos(g2) * b * f, zc + Math.sin(g2) * c * f];
        const base = en(w, 1);
        const sube = Math.max(w > Math.PI / 2 ? Math.PI - w : w, (50 * Math.PI) / 180);
        const dy = -Math.cos(sube) * Math.sign(Math.cos(w)) * (Math.abs(Math.cos(w)) < 0.01 ? 0 : 1);
        const punta: V3 = [0, base[1] + dy * alto * R, base[2] + Math.sin(sube) * alto * R];
        placas.push(M.hull([[en(w - 0.3, 0.9), g / 2], [en(w + 0.3, 0.9), g / 2], [punta, 0.35 * g]].map(([q, r]) => elipsoide(t, q as V3, [r as number, r as number, r as number], 16))));
      }
      return { detalle: placas };
    }
    case 'perro': {
      // Cuelgan pegadas a la cabeza; la punta se apoya en diagonal por dentro.
      const punta = bola(t, [1.02 * a, 0.02 * b, zc - 0.22 * c], [0.17 * R, 0.27 * R, 0.3 * R], [1, 0], 0.9 * R);
      return { detalle: par(M.hull([punta, elipsoide(t, p(0.7, 0.02, 0.6), [0.17 * R, 0.24 * R, 0.17 * R], 28)])) };
    }
    case 'elfo': return { figura: par(M.hull([
      bola(t, p(0.95, 0.05, -0.06), [0.13 * R, 0.11 * R, 0.23 * R], [1, 0], 0.7 * R), elipsoide(t, [1.42 * a, 0.12 * b, zc + 0.52 * c], [0.05 * R, 0.05 * R, 0.05 * R], 16),
    ])) };
    case 'leon': {
      const n = 14;
      const melena = Array.from({ length: n }, (_, i) => {
        const w = ((i + 0.5) * 2 * Math.PI) / n;
        const [x, z] = [Math.cos(w), Math.sin(w)];
        return bola(t, [x * a, 0.12 * b, zc + z * c], [0.31 * R, 0.34 * R, 0.31 * R], [x, 0], 0.9 * R, 24);
      });
      return { detalle: melena, encima: par(bola(t, [0.72 * a, -0.05 * b, zc + 0.98 * c], [0.2 * R, 0.15 * R, 0.2 * R], [1, 0], 0.4 * R)) };
    }
    case 'reno': {
      const asta = (...bolas: [number, number, number][]) => cadena(t, bolas.map(([x, z, r]) => [[x * a, 0, zc + z * c], Math.max(1, r * R)]));
      return {
        detalle: [...par(asta([0.38, 0.75, 0.12], [0.62, 1.25, 0.11], [0.74, 1.85, 0.07])), ...par(asta([0.6, 1.2, 0.09], [1.02, 1.68, 0.07])), ...par(asta([0.68, 1.5, 0.08], [0.44, 1.86, 0.06]))],
        figura: par(M.hull([bola(t, p(0.9, 0, 0.36), [0.12 * R, 0.09 * R, 0.13 * R], [1, 0], 0.5 * R), elipsoide(t, [1.24 * a, 0, zc + 0.78 * c], [0.05 * R, 0.05 * R, 0.05 * R], 16)])),
      };
    }
    case 'unicornio': {
      const oreja = M.hull([
        elipsoide(t, p(0.42, 0, 0.75), [0.13 * R, 0.1 * R, 0.1 * R], 20), elipsoide(t, p(0.76, 0, 0.5), [0.13 * R, 0.1 * R, 0.1 * R], 20),
        elipsoide(t, [0.74 * a, 0, zc + 1.28 * c], [0.05 * R, 0.05 * R, 0.05 * R], 16),
      ]);
      // Cuerno con vueltas: cada anillo es un poco más estrecho que el de debajo.
      const n = 5;
      const cuerno = Array.from({ length: n }, (_, i) => {
        const pie = (u: number, r: number): [V3, number] => [[0, (-0.5 - 0.2 * u) * b, zc + (0.72 + 1.05 * u) * c], r * R];
        return cadena(t, [pie(i / n, 0.22 - 0.034 * i), pie((i + 1) / n, 0.15 - 0.026 * i)]);
      });
      return { figura: par(oreja), detalle: cuerno };
    }
    case 'tornillos': {
      const disco = (r: number, x0: number, x1: number) => M.hull([
        M.cylinder(x1 - x0, r, r, 32).rotate([0, 90, 0]).translate([x0, 0, zc]), [x0 - 0.35 * R, 0, zc - r - (x1 - x0) - 0.35 * R],
      ]);
      return { detalle: par(disco(0.26 * R, a - 0.1 * R, a + 0.1 * R)), figura: par(disco(0.14 * R, a, a + 0.22 * R)) };
    }
  }
}

/** Nariz u hocico. `volumen` es la parte que sobresale y sobre la que se puede dibujar la boca. */
function construirNariz(t: Taller, id: Nariz, k: CabezaHecha): Partes & { volumen?: (d: number) => Manifold; perfil?: CrossSection } {
  const { kit, R } = t;
  const { b, zc } = k;
  const frente: Vec2 = [0, -1];
  switch (id) {
    case 'ninguna': return {};
    case 'bolita': return { figura: [bola(t, [0, -b, zc - 0.14 * R], 0.13 * R, frente, 0.4 * R)] };
    case 'hocico': {
      const volumen = (d: number) => bola(t, [0, -0.84 * b, zc - 0.34 * R], [0.42 * R + d, 0.32 * R + d, 0.29 * R + d], frente, 0.5 * R, 48);
      return { figura: [volumen(0)], volumen, detalle: [bola(t, [0, -0.84 * b - 0.27 * R, zc - 0.18 * R], [0.15 * R, 0.1 * R, 0.1 * R], frente, 0.3 * R)] };
    }
    case 'gato': {
      const nariz = kit.poligono([[-0.1 * R, -0.1 * R], [0.1 * R, -0.1 * R], [0, -0.22 * R]]).offset(0.03 * R, 'Round', 2, 16);
      const bigotes = [-1, 1].flatMap((s) => [[-0.18, -0.12], [-0.3, -0.33]].map(([y0, y1]) =>
        linea(kit, [[s * 0.4 * R, y0 * R], [s * 0.74 * R, y1 * R]], t.trazo)));
      return { perfil: kit.CS.union([nariz, ...bigotes]) };
    }
    case 'payaso': return { detalle: [bola(t, [0, -b, zc - 0.02 * R], 0.2 * R, frente, 0.3 * R)] };
    case 'cerdo': {
      const volumen = (d: number) => bola(t, [0, -0.9 * b, zc - 0.17 * R], [0.31 * R + d, 0.26 * R + d, 0.2 * R + d], frente, 0.5 * R, 48);
      return { figura: [volumen(0)], volumen, perfil: kit.CS.union([-1, 1].map((s) => kit.circulo(1).scale([0.06 * R, 0.09 * R]).translate([s * 0.12 * R, -0.17 * R]))) };
    }
    case 'zanahoria': // Apunta hacia arriba: así se sostiene sola al imprimir.
      return { detalle: [kit.M.hull([bola(t, [0, -0.92 * b, zc - 0.1 * R], 0.15 * R, frente, 0.4 * R), elipsoide(t, [0, -b - 0.5 * R, zc + 0.36 * R], [0.05 * R, 0.05 * R, 0.05 * R], 16)])] };
    case 'bigote': {
      const lado = (s: number) => kit.CS.union([
        kit.CS.hull([kit.circulo(0.09 * R, s * 0.06 * R, -0.25 * R), kit.circulo(0.09 * R, s * 0.3 * R, -0.27 * R)]),
        kit.CS.hull([kit.circulo(0.09 * R, s * 0.3 * R, -0.27 * R), kit.circulo(0.04 * R, s * 0.52 * R, -0.12 * R)]),
      ]);
      return { figura: [bola(t, [0, -b, zc - 0.08 * R], 0.13 * R, frente, 0.4 * R)], perfil: kit.CS.union([lado(-1), lado(1)]) };
    }
    case 'pico': {
      const e = (x: number, y: number, z: number, r: number) => elipsoide(t, [x * R, -b + y * R, zc + z * R], [r * R, r * R, r * R], 16);
      return { detalle: [kit.M.hull([e(-0.26, 0.12, -0.24, 0.08), e(0.26, 0.12, -0.24, 0.08), e(0, 0.1, -0.08, 0.08), e(0, -0.32, -0.26, 0.07), [0, -b + 0.35 * R, zc - 0.98 * R]])] };
    }
  }
}

/** Ojos vistos de frente, con el centro de la cabeza en el origen. `blanco` va debajo, del primer color. */
function perfilOjos(t: Taller, id: Ojos, ancho: number): { oscuro: CrossSection; blanco?: CrossSection } {
  const { kit, R, trazo } = t;
  const x = 0.4 * ancho, y = 0.12 * R;
  const los2 = (f: (s: number) => CrossSection) => kit.CS.union([f(-1), f(1)]);
  switch (id) {
    case 'brillantes': return { oscuro: los2((s) => kit.circulo(1).scale([0.155 * R, 0.215 * R]).translate([s * x, y])
      .subtract(kit.circulo(0.065 * R, s * x + 0.045 * R, y + 0.09 * R))) };
    case 'grandes': return {
      blanco: los2((s) => kit.circulo(0.27 * R, s * 0.36 * ancho, y + 0.06 * R)),
      oscuro: los2((s) => kit.circulo(0.15 * R, s * 0.31 * ancho, y + 0.03 * R).subtract(kit.circulo(0.05 * R, s * 0.31 * ancho + 0.05 * R, y + 0.09 * R))),
    };
    case 'felices': return { oscuro: los2((s) => linea(kit, arco(s * x, y - 0.06 * R, 0.17 * R, 15, 165), Math.max(trazo, 0.08 * R))) };
    case 'guino': return { oscuro: kit.CS.union([
      kit.circulo(1).scale([0.155 * R, 0.215 * R]).translate([-x, y]).subtract(kit.circulo(0.065 * R, -x + 0.045 * R, y + 0.09 * R)),
      linea(kit, arco(x, y - 0.06 * R, 0.17 * R, 15, 165), Math.max(trazo, 0.08 * R)),
    ]) };
    case 'gafas': return { oscuro: kit.CS.union([
      los2((s) => kit.circulo(0.29 * R, s * x, y).subtract(kit.circulo(0.29 * R - Math.max(trazo, 0.075 * R), s * x, y)).add(kit.circulo(0.1 * R, s * x, y))),
      linea(kit, [[-x + 0.26 * R, y + 0.03 * R], [x - 0.26 * R, y + 0.03 * R]], Math.max(trazo, 0.075 * R)),
    ]) };
    case 'robot': return { oscuro: los2((s) => kit.rectanguloRedondeado(0.38 * R, 0.38 * R, 0.07 * R).translate([s * x, y])
      .subtract(kit.rectanguloRedondeado(0.15 * R, 0.15 * R, 0.02 * R).translate([s * x, y]))) };
    case 'ciclope': return {
      blanco: kit.circulo(0.42 * R, 0, y + 0.08 * R),
      oscuro: kit.circulo(0.22 * R, 0, y + 0.04 * R).subtract(kit.circulo(0.07 * R, 0.08 * R, y + 0.13 * R)),
    };
    case 'dormidos': return { oscuro: los2((s) => linea(kit, arco(s * x, y + 0.08 * R, 0.17 * R, 195, 345), Math.max(trazo, 0.08 * R))) };
    case 'sol': return { oscuro: kit.CS.union([
      los2((s) => kit.CS.hull([kit.rectanguloRedondeado(0.56 * R, 0.16 * R, 0.07 * R).translate([s * 0.95 * x, y + 0.12 * R]), kit.circulo(0.17 * R, s * 1.02 * x, y - 0.08 * R)])
        .subtract(linea(kit, [[s * x - 0.1 * R, y - 0.02 * R], [s * x + 0.02 * R, y + 0.1 * R]], 0.055 * R))),
      kit.rectanguloRedondeado(1.2 * x, 0.1 * R, 0.02 * R).translate([0, y + 0.14 * R]),
    ]) };
    case 'parche': return { oscuro: kit.CS.union([
      kit.circulo(1).scale([0.155 * R, 0.215 * R]).translate([-x, y]).subtract(kit.circulo(0.065 * R, -x + 0.045 * R, y + 0.09 * R)),
      kit.CS.hull([kit.circulo(0.2 * R, x, y + 0.04 * R), kit.circulo(0.12 * R, x, y - 0.12 * R)]),
      linea(kit, [[-0.62 * ancho, 0.62 * R], [x, y + 0.08 * R], [0.95 * ancho, y - 0.06 * R]], Math.max(trazo, 0.075 * R)),
    ]) };
    case 'corazones': return { oscuro: los2((s) => kit.icono('corazon', 0.48 * R).translate([s * x, y])) };
    case 'estrellas': return { oscuro: los2((s) => kit.icono('estrella', 0.52 * R).translate([s * x, y])) };
    case 'enfadados': return { oscuro: los2((s) => {
      const ojo = kit.circulo(1).scale([0.19 * R, 0.21 * R]).translate([s * x, y]);
      const parpado = kit.poligono([[0, y - 0.03 * R], [s * 0.7 * R, y + 0.3 * R], [s * 0.7 * R, y + R], [0, y + R]]);
      return ojo.subtract(parpado).subtract(kit.circulo(0.05 * R, s * x + 0.02 * R, y - 0.02 * R));
    }) };
  }
}

function perfilBoca(t: Taller, id: Boca): CrossSection {
  const { kit, R } = t;
  const y = -0.36 * R, g = Math.max(t.trazo, 0.07 * R);
  switch (id) {
    case 'ninguna': return kit.vacio();
    case 'sonrisa': return linea(kit, arco(0, y + 0.18 * R, 0.27 * R, 212, 328), g);
    case 'risa': {
      const media = kit.circulo(0.26 * R, 0, y + 0.07 * R).subtract(kit.CS.square([R, R]).translate([-R / 2, y + 0.07 * R]));
      // Los dientes son un hueco: se ven del color de la cara.
      return media.subtract(kit.rectanguloRedondeado(0.34 * R, 0.07 * R, 0.01 * R).translate([0, y]));
    }
    case 'sorpresa': return kit.circulo(1).scale([0.12 * R, 0.15 * R]).translate([0, y]);
    case 'colmillos': {
      const boca = kit.CS.hull([kit.circulo(0.07 * R, -0.36 * R, y + 0.06 * R), kit.circulo(0.07 * R, 0.36 * R, y + 0.06 * R), kit.circulo(0.1 * R, 0, y - 0.08 * R)]);
      const diente = (x: number) => kit.poligono([[(x - 0.08) * R, y + 0.14 * R], [(x + 0.08) * R, y + 0.14 * R], [x * R, y - 0.04 * R]]);
      return boca.subtract(kit.CS.union([diente(-0.2), diente(0.2)]));
    }
    case 'lengua': return kit.CS.union([
      linea(kit, arco(0, y + 0.18 * R, 0.27 * R, 212, 328), g), linea(kit, [[0.07 * R, y - 0.1 * R], [0.09 * R, y - 0.2 * R]], 0.17 * R),
    ]);
    case 'dientes': {
      const media = kit.circulo(0.26 * R, 0, y + 0.07 * R).subtract(kit.CS.square([R, R]).translate([-R / 2, y + 0.07 * R]));
      return media.subtract(kit.CS.union([-1, 1].map((s) => kit.rectanguloRedondeado(0.12 * R, 0.24 * R, 0.02 * R).translate([s * 0.09 * R, y + 0.07 * R]))));
    }
    case 'triste': return linea(kit, arco(0, y - 0.24 * R, 0.25 * R, 35, 145), g);
    case 'barba': // Solo la boca: la barba tiene volumen y la pone construirCara.
      return kit.vacio();
    case 'rejilla': {
      let r = kit.rectanguloRedondeado(0.8 * R, 0.26 * R, 0.05 * R).translate([0, y]);
      for (const x of [-0.2, 0, 0.2]) r = r.subtract(kit.CS.square([Math.max(0.6, 0.045 * R), 0.16 * R], true).translate([x * R, y]));
      return r;
    }
  }
}

export function construirCara(t: Taller, piezas: { ojos: Ojos; nariz: Nariz; boca: Boca }, k: CabezaHecha): Partes & { perfil: CrossSection } {
  const { kit, relieve } = t;
  const nariz = construirNariz(t, piezas.nariz, k);
  const cara = (d: number) => (nariz.volumen ? k.cuerpo(d).add(nariz.volumen(d)) : k.cuerpo(d));
  const ojos = perfilOjos(t, piezas.ojos, k.a);
  const boca = perfilBoca(t, piezas.boca).translate([0, nariz.volumen ? -0.08 * t.R : 0]);
  const dibujo = kit.CS.union([boca, nariz.perfil ?? kit.vacio()]).translate([0, k.zc]);
  const menor = cara(-0.8);
  const figura = [...(nariz.figura ?? [])];
  const detalle = [...(nariz.detalle ?? [])];
  if (!dibujo.isEmpty()) detalle.push(kit.parcheDePie(dibujo, cara(relieve), menor));
  if (piezas.boca === 'barba') {
    // De patilla a patilla, bajando por la barbilla hasta el pecho, con la sonrisa hueca.
    const { a, c } = k;
    const { R } = t;
    const contorno = kit.poligono(suave([[-1.2 * a, 0.02 * c], [-0.86 * a, -0.06 * c], [-0.6 * a, -0.3 * c], [-0.28 * a, -0.26 * c], [0, -0.32 * c], [0.28 * a, -0.26 * c], [0.6 * a, -0.3 * c], [0.86 * a, -0.06 * c], [1.2 * a, 0.02 * c], [0.9 * a, -0.9 * c], [0, -1.5 * c], [-0.9 * a, -0.9 * c], [-1.2 * a, 0.02 * c]]));
    const boca = linea(kit, arco(0, -0.36 * R, 0.17 * R, 205, 335), Math.max(t.trazo, 0.08 * R));
    detalle.push(kit.parcheDePie(contorno.subtract(boca).translate([0, k.zc]), k.cuerpo(1.3), menor));
  }
  const oscuro = ojos.oscuro.translate([0, k.zc]);
  if (ojos.blanco) figura.push(kit.parcheDePie(ojos.blanco.translate([0, k.zc]), cara(relieve), menor));
  detalle.push(kit.parcheDePie(oscuro, cara(ojos.blanco ? 1.7 * relieve : relieve), menor));
  return { figura, detalle, perfil: kit.CS.union([oscuro, dibujo]) };
}
