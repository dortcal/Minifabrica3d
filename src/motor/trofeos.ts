// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Trofeos de pie y de una pieza: una peana y, encima, una copa, una estrella, un balón o un medallón.
 *
 * Se imprimen de pie y SIN soportes. Por eso ninguna superficie que mira hacia abajo se abre más de
 * 45° (salvo los relieves, que sobresalen muy poco): los pies se ensanchan en cono, las asas suben
 * en diagonal y el medallón baja en punta hasta el pie.
 *
 * Los remates se dibujan con altura 1 y se escalan; el apoyo está en z = 0. El frente mira a -y.
 */
import type { CrossSection, Manifold } from 'manifold-3d';
import type { Peana, Remate } from './formas';
import type { Kit } from './kit';
import type { Vec2 } from './tipos';

/** Lo que sobresalen las letras y los dibujos (mm). */
export const RELIEVE_TROFEO = 1.2;
/** Pared de la copa (mm): seis pasadas de una boquilla de 0,4. */
export const PARED_COPA = 2.4;
/** Radio mínimo del pie: por debajo, un golpe lo parte (mm). */
const RADIO_PIE_MINIMO = 4;
const R45 = Math.SQRT1_2;

/** Sitio para el número o el dibujo: un círculo en el frente. */
export interface CaraRemate { radio: number; z: number }

export interface CuerpoRemate {
  solido: Manifold;
  /** Dónde va la decoración; null si no lleva (el balón). */
  cara: CaraRemate | null;
  /** El cuerpo de la cara hinchado `RELIEVE_TROFEO` mm, para cortar el relieve. */
  mayor: Manifold | null;
  /** Hueco que se quita al final (el interior de la copa). */
  hueco: Manifold | null;
}

/** Contorno cerrado y simétrico a partir de su lado derecho, de abajo arriba. */
const simetrico = (kit: Kit, lado: Vec2[]): CrossSection =>
  kit.poligono([...lado, ...[...lado].reverse().map(([x, y]): Vec2 => [-x, y])]);

/** Pie torneado: base ancha, cuello fino y una anilla. Termina en z = 0,2 con radio `cuello`. */
function pie(base: number, cuello: number): Vec2[] {
  const pts: Vec2[] = [[base, 0], [base, 0.025]];
  for (let i = 1; i <= 12; i++) {
    const u = i / 12;
    pts.push([cuello + (base - cuello) * (1 - u) ** 2.4, 0.025 + 0.105 * u]);
  }
  pts.push([cuello, 0.14], [cuello + 0.028, 0.168], [cuello, 0.196]);
  return pts;
}

/**
 * Construye el remate con `alto` mm de altura. `radioBase` es lo más ancho que puede ser el pie
 * para no salirse de la peana.
 */
export function construirRemate(kit: Kit, id: Remate, alto: number, radioBase: number): CuerpoRemate {
  const u = 1 / alto; // un milímetro en unidades del dibujo
  const cuello = Math.max(0.05, RADIO_PIE_MINIMO * u);
  const base = Math.max(cuello + 0.03, Math.min(0.2, radioBase * u));
  const mm = (cs: CrossSection) => cs.scale([alto, alto]);
  const tornear = (lado: Vec2[]) => kit.revolucion(mm(simetrico(kit, lado)));

  switch (id) {
    case 'copa': {
      const lado = pie(base, cuello);
      // Cono a 45°, arco que lo endereza y pared casi recta hasta el labio.
      const z0 = 0.25, rCono = 0.2, zCono = z0 + rCono - cuello;
      lado.push([cuello, z0], [rCono, zCono]);
      const rArco = 0.1 / (1 - R45);
      for (let i = 1; i <= 16; i++) {
        const a = Math.PI / 4 * (1 - i / 16);
        lado.push([rCono + rArco * (Math.cos(a) - R45), zCono + rArco * (R45 - Math.sin(a))]);
      }
      const labio: Vec2[] = [[0.308, 0.955], [0.33, 0.98]];
      const fuera = mm(simetrico(kit, [...lado, ...labio, [0.33, 1]]));
      // El vaso sigue por encima del borde para que, al encogerlo, el hueco quede abierto.
      const vaso = mm(simetrico(kit, [...lado, [0.308, 0.955], [0.31, 1.2]]));
      const suelo = 0.4 * alto;
      const hueco = vaso.offset(-PARED_COPA, 'Round', 2, 64).simplify(0.02)
        .intersect(kit.CS.square([alto, alto]).translate([-alto / 2, suelo]));
      // Asas: un rombo alargado hueco. Todos sus techos suben a 45° o más.
      const asa = mm(kit.poligono([[0.18, 0.45], [0.43, 0.7], [0.43, 0.8], [0.26, 0.97]]))
        .offset(-0.06 * alto, 'Round', 2, 48).offset(0.06 * alto, 'Round', 2, 48);
      const aro = asa.subtract(asa.offset(-Math.max(3.2, 0.045 * alto), 'Round', 2, 48));
      const asas = kit.placaDePie(kit.CS.union([aro, aro.mirror([1, 0])]), Math.max(5, 0.07 * alto));
      return {
        solido: kit.revolucion(fuera).add(asas),
        cara: { radio: 0.165 * alto, z: 0.775 * alto },
        mayor: kit.revolucion(vaso.offset(RELIEVE_TROFEO, 'Round', 2, 64).simplify(0.02)),
        hueco: kit.revolucion(hueco),
      };
    }

    case 'estrella': {
      const R = 0.34, cy = 1 - R, INTERIOR = 0.55; // con 0,55 los brazos suben a 48°: no cuelgan
      const patas = cy - 0.809 * R, apoyo = patas + 0.018, rApoyo = 0.66 * R;
      const lado = pie(base, cuello);
      lado.push([cuello, apoyo - 0.024 - (rApoyo - cuello)], [rApoyo, apoyo - 0.024], [rApoyo, apoyo]);
      const grosor = Math.max(8, 0.13 * alto);
      const redondeo = 1.2;
      const contorno = (r: number) => {
        const e = kit.perfilEstrella(5, INTERIOR, r * alto).offset(-redondeo, 'Round', 2, 32).offset(redondeo, 'Round', 2, 32);
        return e.translate([0, alto - e.bounds().max[1]]); // al redondear baja la punta: se sube
      };
      const estrella = contorno(R);
      // Entre las patas habría un puente en el aire: se cierra, algo metido para que se vea la estrella.
      const cierre = mm(kit.poligono([[-0.588 * R, apoyo - 0.01], [0.588 * R, apoyo - 0.01], [0, cy - 0.42 * R]]));
      return {
        solido: kit.M.union([
          tornear(lado), kit.placaDePie(estrella, grosor), kit.placaDePie(cierre, grosor - 5),
        ]),
        cara: { radio: 0.52 * R * alto, z: cy * alto },
        mayor: kit.placaDePie(estrella, grosor + 2 * RELIEVE_TROFEO),
        hueco: null,
      };
    }

    case 'medallon': {
      const R = 0.33, cy = 1 - R;
      const lado = pie(base, cuello);
      lado.push([cuello, 0.31]);
      const grosor = Math.max(8, 0.1 * alto, 2 * cuello * alto + 1);
      const disco = mm(kit.circulo(R * 50).scale([1 / 50, 1 / 50]).translate([0, cy]));
      // El disco baja en punta (a 45°) hasta el pie: su parte de abajo no necesita soportes.
      const punta = mm(kit.poligono([[-R * R45, cy - R * R45], [0, cy - 2 * R * R45], [R * R45, cy - R * R45]]));
      return {
        solido: kit.M.union([tornear(lado), kit.placaDePie(kit.CS.union([disco, punta]), grosor)]),
        cara: { radio: R * alto, z: cy * alto },
        mayor: kit.placaDePie(disco, grosor + 2 * RELIEVE_TROFEO),
        hueco: null,
      };
    }

    case 'balon': {
      const R = 0.3, cy = 1 - R;
      // Portabalón: un cono a 45° algo mayor que el balón, para que se vea dónde se apoya.
      const lado = pie(base, cuello);
      const vertice = cy - R / R45 - 0.03;
      lado.push([cuello, vertice + cuello], [0.235, vertice + 0.235], [0.235, vertice + 0.255]);
      const b = balon(kit, R * alto);
      // Arriba hay una costura hundida: se sube esa pizca para que el trofeo mida lo pedido.
      return { solido: tornear(lado).add(b.translate([0, 0, alto - b.boundingBox().max[2]])), cara: null, mayor: null, hueco: null };
    }
  }
}

/** Balón de fútbol: los 12 pentágonos hundidos y las costuras que los unen. */
function balon(kit: Kit, R: number): Manifold {
  const FONDO = 0.8, COSTURA = 1;
  type V3 = [number, number, number];
  const fi = (1 + Math.sqrt(5)) / 2, n = Math.hypot(1, fi);
  const vertices: V3[] = [];
  for (const a of [-1, 1]) for (const b of [-fi, fi]) vertices.push([0, a, b], [a, b, 0], [b, 0, a]);
  // Se gira el icosaedro para que un pentágono mire al frente (-y).
  const c = 1 / n, s = fi / n;
  const p = vertices.map(([x, y, z]): V3 => [x / n, (y * s + z * c) / n * -1, (-y * c + z * s) / n]);
  const mas = (a: V3, b: V3, t: number): V3 => [a[0] + b[0] * t, a[1] + b[1] * t, a[2] + b[2] * t];
  const punto = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const lejos = 1.6 * R;
  const cortes: Manifold[] = [];
  p.forEach((v, i) => {
    const vecinos = p.filter((w, j) => j !== i && punto(v, w) > 0.4);
    // Icosaedro truncado: cada esquina del pentágono está a un tercio de la arista.
    const esquinas = vecinos.map((w) => mas([v[0] * 2 / 3, v[1] * 2 / 3, v[2] * 2 / 3], w, 1 / 3));
    cortes.push(kit.M.hull([[0, 0, 0], ...esquinas.map((e): V3 => [e[0] * lejos, e[1] * lejos, e[2] * lejos])]));
    for (const w of vecinos) {
      if (p.indexOf(w) < i) continue;
      const cruz: V3 = [v[1] * w[2] - v[2] * w[1], v[2] * w[0] - v[0] * w[2], v[0] * w[1] - v[1] * w[0]];
      const k = COSTURA / 2 / Math.hypot(...cruz);
      const plano: V3[] = [[0, 0, 0], [v[0] * lejos, v[1] * lejos, v[2] * lejos], [w[0] * lejos, w[1] * lejos, w[2] * lejos]];
      cortes.push(kit.M.hull([...plano.map((q) => mas(q, cruz, k)), ...plano.map((q) => mas(q, cruz, -k))]));
    }
  });
  const esfera = kit.M.sphere(R, 96);
  return esfera.subtract(kit.M.union(cortes).subtract(kit.M.sphere(R - FONDO, 96)));
}

export interface CuerpoPeana {
  solido: Manifold;
  /** Zona plana del frente para el texto (mm): ancho y altura entre `z0` y `z1`. */
  frente: { ancho: number; z0: number; z1: number };
  /** Cuerpo hinchado o encogido `d` mm, para el relieve de delante y el texto hundido de detrás. */
  cuerpo: (d: number) => Manifold;
  /** Radio que queda libre arriba para el pie del remate. */
  radioLibre: number;
}

/** Peana de `ancho` mm: siempre se estrecha hacia arriba, así que no necesita soportes. */
export function construirPeana(kit: Kit, id: Peana, ancho: number, alto: number): CuerpoPeana {
  const fondo = id === 'redonda' ? ancho : ancho * 0.8;
  const planta = (dentro: number) => (id === 'redonda'
    ? kit.circulo(ancho / 2 - dentro)
    : kit.rectanguloRedondeado(ancho - 2 * dentro, fondo - 2 * dentro, 3));
  const escalon = id === 'escalones' ? Math.max(4, alto * 0.18) : 0;
  const tapa = Math.max(2.4, alto * 0.1);
  const metido = id === 'escalones' ? 3.5 : 0;
  const z1 = alto - tapa;
  const cuerpo = (d: number) => kit.extruir(planta(metido - d), z1 - escalon, escalon);
  const partes = [cuerpo(0), kit.extruir(planta(metido + 2), alto)];
  if (escalon) partes.push(kit.extruir(planta(0), escalon));
  const w = ancho - 2 * metido;
  return {
    solido: kit.M.union(partes),
    frente: { ancho: id === 'redonda' ? w * 0.76 : w - 6, z0: escalon, z1 },
    cuerpo,
    radioLibre: fondo / 2 - metido - 3,
  };
}

/** Dibujo de frente de cada remate para las tarjetas de la interfaz. */
export function muestraRemate(kit: Kit, id: Remate): CrossSection {
  if (id === 'balon') {
    return kit.CS.union([kit.icono('balon', 60).translate([0, 40]), kit.poligono([[-22, 12], [22, 12], [6, -6], [6, -22], [20, -30], [-20, -30], [-6, -22], [-6, -6]])]);
  }
  const { solido } = construirRemate(kit, id, 100, 20);
  const sombra = solido.rotate([-90, 0, 0]).project();
  return id === 'medallon' ? sombra.subtract(kit.icono('estrella', 40).translate([0, 67])) : sombra;
}

/** Dibujo de frente de cada peana (la redonda, vista un poco desde arriba, para distinguirla). */
export function muestraPeana(kit: Kit, id: Peana): CrossSection {
  switch (id) {
    case 'cuadrada': return kit.CS.union([kit.rectanguloRedondeado(60, 30, 2), kit.rectanguloRedondeado(52, 38, 2)]);
    case 'escalones': return kit.CS.union([
      kit.rectanguloRedondeado(70, 10, 2).translate([0, -14]), kit.rectanguloRedondeado(56, 34, 2).translate([0, -2]), kit.rectanguloRedondeado(46, 12, 2).translate([0, 15]),
    ]);
    case 'redonda': {
      const tapa = kit.circulo(30).scale([1, 0.32]);
      return kit.CS.union([kit.CS.square([60, 26], true), tapa.translate([0, -13])])
        .subtract(tapa.translate([0, 13])).add(tapa.scale([0.86, 0.8]).translate([0, 14]));
    }
  }
}
