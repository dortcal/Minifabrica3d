// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Trofeos de pie y de una pieza: una peana y, encima, un remate (copas, placas con sitio para el número,
 * balones, un cohete…).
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
  /** Dónde va la decoración; null en los que no están en REMATES_CON_CARA. */
  cara: CaraRemate | null;
  /** El cuerpo de la cara hinchado `RELIEVE_TROFEO` mm, para cortar el relieve. */
  mayor: Manifold | null;
  /** Hueco que se quita al final (el interior de las copas y la corona). */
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
 * Cuña a 45° que baja desde los dos lados de un perfil simétrico hasta una punta: con ella, la parte
 * de abajo de una placa (el escudo, el corazón) no necesita soportes.
 */
function cunaInferior(kit: Kit, perfil: CrossSection): { cuna: CrossSection; punta: number } {
  let punta = Infinity, lado = 0;
  for (const [x, y] of perfil.toPolygons().flat()) {
    if (y - Math.abs(x) < punta) { punta = y - Math.abs(x); lado = Math.abs(x); }
  }
  return { cuna: lado > 0.1 ? kit.poligono([[0, punta], [lado, punta + lado], [-lado, punta + lado]]) : kit.vacio(), punta };
}

/** Puntos de un arco del perfil de una esfera de centro (0, cy), entre dos ángulos en grados. */
const arco = (R: number, cy: number, desde: number, hasta: number, n = 32): Vec2[] => Array.from({ length: n + 1 }, (_, i) => {
  const a = ((desde + ((hasta - desde) * i) / n) * Math.PI) / 180;
  return [R * Math.cos(a), cy + R * Math.sin(a)];
});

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
  const sinCara = (solido: Manifold): CuerpoRemate => ({ solido, cara: null, mayor: null, hueco: null });

  /** Vaso torneado y hueco: `vaso` es su pared por fuera (sin el pie), `labio` el borde y `suelo` dónde empieza el hueco. */
  const vasija = (vaso: Vec2[], labio: Vec2[], suelo: number, cara: CaraRemate, extra?: Manifold): CuerpoRemate => {
    const lado = [...pie(base, cuello), ...vaso];
    // El vaso sigue por encima del borde para que, al encogerlo, el hueco quede abierto.
    const alargado = mm(simetrico(kit, [...lado, [lado[lado.length - 1][0] + 0.002, 1.2]]));
    const hueco = alargado.offset(-PARED_COPA, 'Round', 2, 64).simplify(0.02)
      .intersect(kit.CS.square([alto, alto]).translate([-alto / 2, suelo * alto]));
    const cuerpo = tornear([...lado, ...labio]);
    return {
      solido: extra ? cuerpo.add(extra) : cuerpo,
      cara: { radio: cara.radio * alto, z: cara.z * alto },
      mayor: kit.revolucion(alargado.offset(RELIEVE_TROFEO, 'Round', 2, 64).simplify(0.02)),
      hueco: kit.revolucion(hueco),
    };
  };
  /** Dos asas: un rombo alargado hueco. `pts` sube y baja a 45° o más, así que no cuelga nada. */
  const asas = (pts: Vec2[]): Manifold => {
    const asa = mm(kit.poligono(pts)).offset(-0.06 * alto, 'Round', 2, 48).offset(0.06 * alto, 'Round', 2, 48);
    const aro = asa.subtract(asa.offset(-Math.max(3.2, 0.045 * alto), 'Round', 2, 48));
    return kit.placaDePie(kit.CS.union([aro, aro.mirror([1, 0])]), Math.max(5, 0.07 * alto));
  };
  /** Placa de pie de `ancho` (fracción del alto) con cuña y pie. La cara se mide desde el centro de la placa. */
  const placa = (perfil: CrossSection, ancho: number, cara: CaraRemate): CuerpoRemate => {
    const t = kit.tamano(perfil), f = (ancho * alto) / t.ancho;
    const centro = alto - (t.alto * f) / 2;
    const silueta = kit.centrar(perfil).scale([f, f]).translate([0, centro]);
    const { cuna, punta } = cunaInferior(kit, silueta);
    const grosor = Math.max(8, 0.1 * alto, 2 * cuello * alto + 1);
    const lado = pie(base, cuello);
    lado.push([cuello, punta * u + 0.11]);
    return {
      solido: kit.M.union([tornear(lado), kit.placaDePie(kit.CS.union([silueta, cuna]), grosor)]),
      cara: { radio: cara.radio * alto, z: centro + cara.z * alto },
      mayor: kit.placaDePie(silueta, grosor + 2 * RELIEVE_TROFEO),
      hueco: null,
    };
  };
  /** Un balón de radio 0,3 sobre un cono a 45° algo mayor, para que se vea dónde se apoya. */
  const sobrePortabalon = (b: Manifold, R: number): CuerpoRemate => {
    const lado = pie(base, cuello);
    const vertice = 1 - R - R / R45 - 0.03;
    lado.push([cuello, vertice + cuello], [0.235, vertice + 0.235], [0.235, vertice + 0.255]);
    // Arriba puede haber una costura hundida: se sube esa pizca para que el trofeo mida lo pedido.
    return sinCara(tornear(lado).add(b.translate([0, 0, alto - b.boundingBox().max[2]])));
  };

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

    case 'balon': return sobrePortabalon(balon(kit, 0.3 * alto), 0.3);
    case 'baloncesto': return sobrePortabalon(balonDeBaloncesto(kit, 0.3 * alto), 0.3);

    case 'copaAlta': return vasija(
      [[cuello, 0.25], [0.15, 0.35 - cuello + 0.05], [0.18, 0.41], [0.2, 0.48], [0.208, 0.56], [0.21, 0.72], [0.218, 0.82], [0.235, 0.9], [0.262, 0.97]],
      [[0.284, 0.992], [0.284, 1]], 0.4, { radio: 0.125, z: 0.665 },
      asas([[0.08, 0.31], [0.42, 0.65], [0.42, 0.79], [0.23, 0.98]]));

    case 'ensaladera': {
      // Cuenco ancho a 45° y pared recta, como los trofeos de tenis.
      const z0 = 0.27, R = 0.37, codo = z0 + R - cuello;
      return vasija([[cuello, z0], [R - 0.03, codo - 0.03], [R - 0.008, codo + 0.005], [R, codo + 0.04], [R, 0.95]],
        [[R + 0.025, 0.975], [R + 0.025, 1]], 0.42, { radio: 0.14, z: 0.79 });
    }

    case 'corona': {
      const z0 = 0.17, R = 0.27, banda = z0 + R - cuello, PUNTAS = 8, valle = 0.68, punta = 0.92, bola = Math.max(0.035, 1.9 * u);
      const pared = (z: number) => R + ((z - banda) / (1 - banda)) * 0.07;
      const c = vasija([[cuello, z0], [R, banda], [pared(punta), punta]], [], 0.44, { radio: 0.115, z: 0.545 });
      // Entre punta y punta, un corte en V que atraviesa la corona de lado a lado.
      const w = 0.098;
      const corte = kit.placaDePie(mm(kit.poligono([[0, valle], [w, punta], [w, 1.3], [-w, 1.3], [-w, punta]])), 2 * alto);
      const cortes = Array.from({ length: PUNTAS / 2 }, (_, i) => corte.rotate([0, 0, (180 / PUNTAS) * (2 * i + 1)]));
      // Cada bola acaba por abajo en un cono a 45°.
      const r = bola * alto, lejos = pared(punta) * alto - PARED_COPA / 2;
      const b = kit.M.hull([kit.M.sphere(r, 32), kit.M.cylinder(0.1, 0.1, 0.1, 8).translate([0, 0, -r / R45])]);
      const bolas = Array.from({ length: PUNTAS }, (_, i) => b.translate([0, -lejos, alto - r]).rotate([0, 0, (360 / PUNTAS) * i]));
      const perlas = kit.M.union(bolas);
      // El hueco respeta las bolas, que asoman un poco hacia dentro.
      return { ...c, solido: c.solido.subtract(kit.M.union(cortes)).add(perlas), hueco: c.hueco!.subtract(perlas) };
    }

    case 'escudo': return placa(kit.perfilEscudo(), 0.62, { radio: 0.215, z: 0.05 });
    case 'corazon': return placa(kit.perfilCorazon(), 0.74, { radio: 0.2, z: 0.06 });

    case 'uno': {
      const b = Math.min(0.24, radioBase * u), r = 1.2;
      const contorno = mm(kit.poligono([
        [-b, -0.1], [b, -0.1], [b, 0.13], [0.1, 0.13], [0.1, 1], [-0.05, 1], [-0.29, 0.83], [-0.29, 0.75], [-0.1, 0.56], [-0.1, 0.13], [-b, 0.13],
      ])).offset(-r, 'Round', 2, 32).offset(r, 'Round', 2, 32).intersect(kit.CS.square([2 * alto, 2 * alto]).translate([-alto, 0]));
      const grosor = Math.max(9, 0.17 * alto);
      // Un escalón por las dos caras para que no parezca una plancha.
      const dentro = contorno.offset(-Math.max(2, 0.032 * alto), 'Round', 2, 32);
      return sinCara(kit.placaDePie(contorno, grosor).add(kit.placaDePie(dentro, grosor + 2 * RELIEVE_TROFEO)));
    }

    case 'diamante': {
      const R = 0.34, v = 0.42, mesa = 0.21, LADOS = 8;
      const anillo = (r: number, z: number, giro: number) => Array.from({ length: LADOS }, (_, i): [number, number, number] => {
        const a = ((i + giro) * 2 * Math.PI) / LADOS;
        return [r * alto * Math.cos(a), r * alto * Math.sin(a), z * alto];
      });
      const gema = kit.M.hull([[0, 0, v * alto], ...anillo(R, v + R, 0), ...anillo(R, v + R + 0.03, 0), ...anillo(mesa, 1, 0.5)]);
      const lado = pie(base, cuello);
      lado.push([cuello, v + cuello - 0.04], [0.15, v + 0.11], [0.15, v + 0.15]);
      return sinCara(tornear(lado).add(gema));
    }

    case 'antorcha': {
      const lado = pie(base, cuello);
      const boca = Math.max(cuello + 0.01, 0.085);
      lado.push([cuello, 0.22], [boca, 0.4], [boca + 0.03, 0.43], [boca + 0.03, 0.445], [boca, 0.465], [0.2, 0.465 + 0.2 - boca], [0.2, 0.62]);
      return sinCara(tornear(lado).add(llama(kit, 0.185 * alto, 0.42 * alto).translate([0, 0, 0.58 * alto])));
    }

    case 'peon': {
      const b = Math.min(0.25, radioBase * u), c = Math.max(cuello, 0.078), R = 0.19, cy = 1 - R;
      const lado: Vec2[] = [[b, 0], [b, 0.07], [b - 0.02, 0.09]];
      for (let i = 0; i <= 12; i++) lado.push([c + (b - 0.035 - c) * (1 - i / 12) ** 2, 0.09 + (0.4 * i) / 12]);
      const collar = 0.15, sube = 0.49 + collar - c;
      lado.push([collar, sube], [collar, sube + 0.02], [c, cy - R * 2 * R45 + c]);
      return sinCara(tornear([...lado, ...arco(R, cy, -45, 89)]));
    }

    case 'lapiz': {
      const r = Math.min(0.155, radioBase * u), b = Math.min(0.24, radioBase * u), PUNTA = 0.022, hombro = 0.68, mina = 0.9;
      const cono = (z: number) => PUNTA + ((r + 0.004 - PUNTA) * (1 - z)) / (1 - hombro);
      const madera = tornear([[r + 0.004, 0], [r + 0.004, hombro], [cono(mina), mina], [cono(mina) - 0.011, mina + 0.002], [PUNTA, 1]]);
      const cuerpo = kit.extruir(mm(kit.poligonoRegular(6, r, 0)), alto);
      return sinCara(cuerpo.intersect(madera).add(tornear([[b, 0], [b, 0.03], [r * 0.8, 0.03 + Math.max(0.03, b - r * 0.8)], [r * 0.8, 0.2]])));
    }

    case 'cohete': {
      const t = Math.min(0.28, radioBase * u), chorro = 0.09;
      const fuselaje: Vec2[] = [[chorro, 0], [chorro, 0.1], [0.15, 0.16], [0.168, 0.28], [0.175, 0.42], [0.17, 0.56], [0.155, 0.68],
        [0.168, 0.694], [0.168, 0.706], [0.15, 0.72], [0.128, 0.79], [0.1, 0.86], [0.066, 0.925], [0.03, 0.978], [0.012, 0.995], [0.008, 1]];
      const perfil = mm(simetrico(kit, fuselaje));
      // Las aletas son las patas: llegan hasta la peana y por dentro hacen un arco a 45°.
      const pata = t - 0.06, arcoZ = Math.max(0, pata - chorro);
      const aleta = mm(kit.poligono([[0, 0.45], [0.16, 0.45], [t, 0.2], [t, 0], [pata, 0], [chorro, arcoZ], [0, arcoZ]]));
      const aletas = kit.placaDePie(kit.CS.union([aleta, aleta.mirror([1, 0])]), Math.max(3.6, 0.055 * alto));
      const solido = kit.M.union([kit.revolucion(perfil), aletas, aletas.rotate([0, 0, 90])]);
      const ventana = mm(kit.circulo(7.2).subtract(kit.circulo(4.6)).scale([0.01, 0.01])).translate([0, 0.56 * alto]);
      return sinCara(kit.relieveDePie(solido, ventana, kit.revolucion(perfil.offset(RELIEVE_TROFEO, 'Round', 2, 64))));
    }
  }
}

/** Llama de cinco lenguas retorcida: se ensancha un poco y acaba en punta. Mide `radio` en lo más ancho. */
function llama(kit: Kit, radio: number, alto: number): Manifold {
  const flor = kit.CS.union([kit.circulo(0.66), ...Array.from({ length: 5 }, (_, i) => {
    const a = (i * 2 * Math.PI) / 5;
    return kit.circulo(0.4, 0.6 * Math.cos(a), 0.6 * Math.sin(a));
  })]).offset(-0.06, 'Round', 2, 32).offset(0.06, 'Round', 2, 32);
  const ancho = (t: number) => (t < 0.25 ? 0.82 + 0.18 * Math.sin((t / 0.25) * (Math.PI / 2)) : 0.06 + 0.94 * Math.cos(((t - 0.25) / 0.75) * (Math.PI / 2)) ** 1.25);
  return flor.scale([radio, radio]).simplify(0.03).extrude(alto, 40, 75).warp((v) => {
    const t = v[2] / alto, k = ancho(t);
    // La punta se mece hacia un lado, como una llama de verdad.
    v[0] = v[0] * k + 0.16 * radio * Math.sin(t * Math.PI * 1.5) * t;
    v[1] *= k;
  });
}

/** Balón de baloncesto: dos costuras en cruz y otras dos curvas a los lados. */
function balonDeBaloncesto(kit: Kit, R: number): Manifold {
  const FONDO = 0.9, COSTURA = Math.max(1.2, 0.07 * R), L = 3 * R;
  const aro = kit.circulo(0.95 * R + COSTURA / 2).subtract(kit.circulo(0.95 * R - COSTURA / 2));
  const costuras = kit.M.union([
    kit.M.cube([COSTURA, L, L], true), kit.M.cube([L, L, COSTURA], true),
    ...[-1, 1].map((s) => kit.placaDePie(aro.translate([s * 1.42 * R, 0]), L)),
  ]);
  return kit.M.sphere(R, 96).subtract(costuras.subtract(kit.M.sphere(R - FONDO, 96)));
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

/** Largo del lado de delante de la peana hexagonal, en partes del ancho. */
const LADO_HEXAGONO = 0.75;
/** Lo que mide la peana de delante atrás, en partes de su ancho. */
export const fondoPeana = (id: Peana) => (id === 'redonda' || id === 'aros' ? 1 : 0.8);

/** Peana de `ancho` mm. No necesita soportes: o se estrecha hacia arriba o se ensancha a 45°. */
export function construirPeana(kit: Kit, id: Peana, ancho: number, alto: number): CuerpoPeana {
  const fondo = ancho * fondoPeana(id);
  const planta = (dentro: number): CrossSection => {
    const w = ancho - 2 * dentro, f = fondo - 2 * dentro;
    switch (id) {
      case 'redonda': case 'aros': return kit.circulo(w / 2);
      case 'ovalada': return kit.CS.circle(1, 96).scale([w / 2, f / 2]);
      case 'hexagonal': {
        // Hexágono con el lado de delante más largo, para que quepa el texto.
        const r = 1.5, x = ancho / 2 - r, y = fondo / 2 - r;
        return kit.poligono([[x, 0], [LADO_HEXAGONO * x, y], [-LADO_HEXAGONO * x, y], [-x, 0], [-LADO_HEXAGONO * x, -y], [LADO_HEXAGONO * x, -y]])
          .offset(r, 'Round', 2, 64).offset(-dentro, 'Round', 2, 64);
      }
      default: return kit.rectanguloRedondeado(w, f, 3);
    }
  };
  const tapa = Math.max(2.4, alto * 0.1);
  const z1 = alto - tapa;
  const conTapa = (cuerpo: Manifold, metido: number) => kit.M.union([cuerpo, kit.extruir(planta(metido + 2), alto)]);

  switch (id) {
    case 'inclinada': {
      // Las cuatro caras se echan hacia atrás, como una pirámide cortada.
      const MENOS = 0.84;
      const cuerpo = (d: number) => planta(-d).extrude(z1, 0, 0, [MENOS, MENOS]);
      const arriba = planta(0).scale([MENOS, MENOS]).offset(-1.5, 'Round', 2, 64);
      return {
        solido: kit.M.union([cuerpo(0), kit.extruir(arriba, tapa + 1, z1 - 1)]),
        frente: { ancho: ancho * MENOS - 4, z0: 0, z1 }, cuerpo, radioLibre: (fondo / 2) * MENOS - 2.5,
      };
    }
    case 'podio': {
      // Tres cajones: el del centro, el más alto, lleva el trofeo. El texto va en la franja que comparten.
      const centro = ancho * 0.42, lado = (ancho - centro) / 2, comun = alto * 0.7;
      const cajon = (x: number, w: number, h: number) => kit.extruir(kit.rectanguloRedondeado(w, fondo, 1.2).translate([x, 0]), h);
      const cuerpo = (d: number) => kit.extruir(kit.rectanguloRedondeado(ancho + 2 * d, fondo + 2 * d, 1.2), comun);
      return {
        solido: kit.M.union([cuerpo(0), cajon(0, centro, alto), cajon(-(ancho - lado) / 2, lado, alto * 0.85)]),
        frente: { ancho: ancho - 5, z0: 0, z1: comun }, cuerpo, radioLibre: Math.min(fondo / 2 - 3, centro / 2 - 1.5),
      };
    }
    case 'aros': {
      const R = ancho / 2, aro = Math.max(2.4, alto * 0.11), dentro = 2;
      const cuerpo = (d: number) => kit.extruir(planta(dentro - d), alto - 2 * aro - dentro, aro);
      const perfil = simetrico(kit, [[R, 0], [R, aro - 0.6], [R - 0.6, aro], [R - dentro, aro], [R - dentro, alto - aro - dentro], [R, alto - aro], [R, alto - 0.8], [R - 0.8, alto]]);
      return { solido: kit.revolucion(perfil), frente: { ancho: (ancho - 2 * dentro) * 0.76, z0: aro, z1: alto - aro - dentro }, cuerpo, radioLibre: R - 3 };
    }
    case 'marco': {
      const cuerpo = (d: number) => kit.extruir(planta(-d), z1);
      const h = z1 - 1.6, w = ancho - 6;
      const marco = kit.rectanguloRedondeado(w, h, 2).subtract(kit.rectanguloRedondeado(w - 2.8, h - 2.8, 1)).translate([0, z1 / 2]);
      return {
        solido: kit.relieveDePie(conTapa(cuerpo(0), 0), marco, cuerpo(RELIEVE_TROFEO)),
        frente: { ancho: w - 5, z0: 1.2, z1: z1 - 1.2 }, cuerpo, radioLibre: fondo / 2 - 3,
      };
    }
    default: {
      const pasos = id === 'escalones' ? 1 : id === 'dosEscalones' ? 2 : 0;
      const escalon = pasos === 1 ? Math.max(4, alto * 0.18) : Math.max(3, alto * 0.12);
      const entra = pasos === 1 ? 3.5 : 2.5;
      const metido = pasos * entra, z0 = pasos * escalon;
      const cuerpo = (d: number) => kit.extruir(planta(metido - d), z1 - z0, z0);
      const partes = [conTapa(cuerpo(0), metido)];
      for (let i = 0; i < pasos; i++) partes.push(kit.extruir(planta(i * entra), (i + 1) * escalon));
      const w = ancho - 2 * metido;
      return {
        solido: kit.M.union(partes),
        frente: { ancho: id === 'redonda' || id === 'ovalada' ? w * 0.76 : id === 'hexagonal' ? ancho * LADO_HEXAGONO - 1 : w - (pasos === 2 ? 5 : 6), z0, z1 },
        cuerpo,
        radioLibre: fondo / 2 - metido - 3,
      };
    }
  }
}

/** Dibujo de frente de cada remate para las tarjetas de la interfaz. */
export function muestraRemate(kit: Kit, id: Remate): CrossSection {
  const soporte = kit.poligono([[-22, 12], [22, 12], [6, -6], [6, -22], [20, -30], [-20, -30], [-6, -22], [-6, -6]]);
  if (id === 'balon' || id === 'baloncesto') return kit.CS.union([kit.icono(id, 60).translate([0, 40]), soporte]);
  const { solido } = construirRemate(kit, id, 100, 26);
  const sombra = solido.rotate([-90, 0, 0]).project();
  // Con la sombra no basta en algunos: se marcan las líneas que los distinguen.
  const raya = (pts: Vec2[], g = 1.6) => kit.CS.union(pts.slice(1).map((p, i) => kit.CS.hull([kit.circulo(g / 2, ...pts[i]), kit.circulo(g / 2, ...p)])));
  switch (id) {
    case 'medallon': return sombra.subtract(kit.icono('estrella', 40).translate([0, 67]));
    case 'diamante': return sombra.subtract(kit.CS.union([raya([[-31, 77], [31, 77]]), raya([[-19, 97], [-13, 77], [0, 45], [13, 77], [19, 97]])]));
    case 'lapiz': return sombra.subtract(kit.CS.union([raya([[-5, 10], [-5, 70]]), raya([[5, 10], [5, 70]]), raya([[-13, 71], [13, 71]])]));
    case 'cohete': return sombra.subtract(kit.circulo(7, 0, 56));
    default: return sombra;
  }
}

/** Dibujo de cada peana de frente (las redondas, vistas un poco desde arriba, para distinguirlas). */
export function muestraPeana(kit: Kit, id: Peana): CrossSection {
  const caja = (w: number, h: number, y: number, x = 0) => kit.rectanguloRedondeado(w, h, 2).translate([x, y]);
  const lata = (rx: number, ry: number, h: number, y = 0) => {
    const t = kit.circulo(1).scale([rx, ry]);
    return kit.CS.union([kit.CS.square([2 * rx, h], true), t.translate([0, -h / 2])])
      .subtract(t.translate([0, h / 2])).add(t.scale([0.9, 0.82]).translate([0, h / 2 + 1])).translate([0, y]);
  };
  switch (id) {
    case 'cuadrada': return kit.CS.union([kit.rectanguloRedondeado(60, 30, 2), kit.rectanguloRedondeado(52, 38, 2)]);
    case 'escalones': return kit.CS.union([caja(70, 10, -14), caja(56, 34, -2), caja(46, 12, 15)]);
    case 'dosEscalones': return kit.CS.union([caja(76, 8, -15), caja(63, 16, -11), caja(50, 32, 1), caja(42, 12, 15)]);
    case 'marco': return kit.CS.union([caja(64, 32, 0), caja(56, 40, 0)])
      .subtract(caja(54, 24, 0).subtract(caja(49, 19, 0)));
    case 'inclinada': return kit.CS.union([kit.poligono([[-36, -18], [36, -18], [28, 15], [-28, 15]]), caja(50, 12, 14)]);
    case 'hexagonal': {
      // Las tres caras que se ven, separadas por sus aristas.
      const aristas = [-1, 1].map((s) => kit.CS.square([1.8, 60], true).translate([s * 20, -6]));
      return kit.poligono([[-34, -12], [-20, -19], [20, -19], [34, -12], [34, 12], [20, 5], [-20, 5], [-34, 12]])
        .subtract(kit.CS.union(aristas)).add(kit.poligono([[-32, 14], [-19, 7.5], [19, 7.5], [32, 14], [19, 20.5], [-19, 20.5]]));
    }
    case 'podio': return kit.CS.union([caja(27, 40, 0), caja(24, 31, -4.5, -25), caja(24, 23, -8.5, 25)]);
    case 'redonda': {
      const tapa = kit.circulo(30).scale([1, 0.32]);
      return kit.CS.union([kit.CS.square([60, 26], true), tapa.translate([0, -13])])
        .subtract(tapa.translate([0, 13])).add(tapa.scale([0.86, 0.8]).translate([0, 14]));
    }
    case 'ovalada': return lata(38, 7, 22);
    case 'aros': {
      const hueco = [-1, 1].map((s) => caja(6, 16, -3, s * 31));
      const franja = (y: number) => kit.circulo(1).scale([30, 8]).translate([0, y]).subtract(kit.circulo(1).scale([30, 8]).translate([0, y + 1.8])).intersect(kit.CS.square([80, 60]).translate([-40, y - 60]));
      return lata(30, 8, 28).subtract(kit.CS.union([...hueco, franja(4), franja(-10)]));
    }
  }
}
