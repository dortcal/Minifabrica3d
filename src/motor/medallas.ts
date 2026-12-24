// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Perfiles 2D de las piezas redondas (medallas y fichas): contornos, bordes decorados y laurel.
 * Los usan las plantillas y también las miniaturas de la interfaz. Todo en milímetros.
 */
import type { CrossSection } from 'manifold-3d';
import type { Adorno, Contorno, Orilla } from './formas';
import type { Kit } from './kit';
import type { Vec2 } from './tipos';

const VUELTA = 2 * Math.PI;

export interface Silueta {
  perfil: CrossSection;
  /** Mayor círculo donde va la decoración: radio y altura de su centro. */
  radioCara: number;
  cy: number;
  /** El borde decorado es un anillo redondo (true) o sigue la silueta (false). */
  anilloRedondo: boolean;
}

/** Contorno de la pieza. `diametro` es su medida más grande (sin la presilla de la cinta). */
export function siluetaMedalla(kit: Kit, id: Contorno, diametro: number): Silueta {
  const R = diametro / 2;
  /** Contorno en coordenadas polares, con un número de puntos múltiplo del de ondas. */
  const polar = (n: number, porOnda: number, radio: (t: number) => number) => {
    const pts: Vec2[] = [];
    for (let i = 0; i < n * porOnda; i++) {
      const a = Math.PI / 2 + (i * VUELTA) / (n * porOnda);
      const r = radio((i % porOnda) / porOnda);
      pts.push([r * Math.cos(a), r * Math.sin(a)]);
    }
    return kit.poligono(pts);
  };
  switch (id) {
    case 'circulo':
      return { perfil: kit.circulo(R), radioCara: R, cy: 0, anilloRedondo: true };
    case 'estriado': {
      // Canto de moneda: una ranura cada 2,4 mm, que una boquilla de 0,4 mm marca bien.
      const n = Math.max(12, Math.round((VUELTA * R) / 2.4));
      return { perfil: polar(n, 8, (t) => R - 0.35 + 0.35 * Math.cos(VUELTA * t)), radioCara: R - 0.7, cy: 0, anilloRedondo: true };
    }
    case 'roseta':
      return { perfil: polar(16, 12, (t) => R * (0.93 + 0.07 * Math.abs(Math.cos(Math.PI * t)))), radioCara: R * 0.92, cy: 0, anilloRedondo: true };
    case 'sol': {
      // Puntas redondeadas: erosionar y dilatar quita los picos que pinchan. Luego se ajusta al tamaño.
      const p = kit.perfilEstrella(20, 0.86, R).offset(-R * 0.03, 'Round', 2, 32).offset(R * 0.03, 'Round', 2, 32);
      return { perfil: ajustarAlto(kit, p, diametro), radioCara: R * 0.86, cy: 0, anilloRedondo: true };
    }
    case 'engranaje': {
      const n = 12, pts: Vec2[] = [];
      const punta = 1 / Math.cos((0.23 * VUELTA) / 12); // para que de diente a diente mida justo el diámetro
      const perfil: [number, number][] = [[-0.36, 0.86], [-0.23, punta], [0.23, punta], [0.36, 0.86]]; // [fracción de paso, radio]
      for (let i = 0; i < n; i++) {
        for (const [f, r] of perfil) {
          const a = Math.PI / 2 - ((i + f) * VUELTA) / n;
          pts.push([R * r * Math.cos(a), R * r * Math.sin(a)]);
        }
      }
      // Entre diente y diente, el fondo sigue el círculo.
      return { perfil: kit.CS.union([kit.poligono(pts), kit.circulo(R * 0.86)]), radioCara: R * 0.85, cy: 0, anilloRedondo: true };
    }
    case 'hexagono': {
      const r = R * 0.06; // esquinas suavizadas
      const p = kit.poligonoRegular(6, R - r * 1.1547, 0).offset(r, 'Round', 2, 64);
      return { perfil: p, radioCara: p.bounds().max[1], cy: 0, anilloRedondo: false };
    }
    case 'octogono': {
      const r = R * 0.06, a = Math.PI / 8;
      // Entre lados opuestos mide justo el diámetro.
      const p = kit.poligonoRegular(8, (R - r) / Math.cos(a), a).offset(r, 'Round', 2, 64);
      return { perfil: p, radioCara: R, cy: 0, anilloRedondo: false };
    }
    case 'estrella': {
      // Ocho puntas anchas: dejan una cara redonda casi tan grande como en el sol.
      const p = kit.perfilEstrella(8, 0.8, R).offset(-R * 0.04, 'Round', 2, 32).offset(R * 0.04, 'Round', 2, 32);
      return { perfil: ajustarAlto(kit, p, diametro), radioCara: R * 0.8, cy: 0, anilloRedondo: true };
    }
    case 'escudo':
      return { perfil: ajustarAlto(kit, kit.perfilEscudo(), diametro), radioCara: R * 0.85, cy: R * 0.12, anilloRedondo: false };
  }
}

function ajustarAlto(kit: Kit, cs: CrossSection, alto: number): CrossSection {
  const c = kit.centrar(cs);
  const e = alto / kit.tamano(c).alto;
  return c.scale([e, e]);
}

/** Ancho del borde decorado (mm): proporcional a la pieza y siempre imprimible. */
export function anchoOrilla(id: Orilla, radioCara: number): number {
  const entre = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));
  switch (id) {
    case 'ninguno': return 0;
    case 'liso': return entre(radioCara * 0.06, 1.4, 2.4);
    case 'puntos': return entre(radioCara * 0.09, 1.6, 3);
    case 'bloques': return entre(radioCara * 0.14, 2, 4.4);
  }
}

/** Borde decorado, metido `margen` mm hacia dentro del canto. */
export function perfilOrilla(kit: Kit, id: Orilla, s: Silueta, margen: number): CrossSection {
  const w = anchoOrilla(id, s.radioCara);
  if (w === 0) return kit.vacio();
  const linea = (d: number) => (s.anilloRedondo ? kit.circulo(s.radioCara - d, 0, s.cy) : s.perfil.offset(-d, 'Round', 2, 64));
  if (id === 'puntos') {
    // Bolitas repartidas por la línea central del borde, con al menos 0,8 mm de separación.
    const camino = linea(margen + w / 2).toPolygons()[0] as Vec2[];
    const largos = camino.map((p, i) => distancia(p, camino[(i + 1) % camino.length]));
    const total = largos.reduce((a, b) => a + b, 0);
    const n = Math.max(6, Math.floor(total / Math.max(w * 1.6, w + 0.8)));
    const bolas: CrossSection[] = [];
    let tramo = 0, hecho = 0;
    for (let i = 0; i < n; i++) {
      const objetivo = (i * total) / n;
      while (hecho + largos[tramo] < objetivo && tramo < camino.length - 1) hecho += largos[tramo++];
      const t = largos[tramo] > 0 ? (objetivo - hecho) / largos[tramo] : 0;
      const a = camino[tramo], b = camino[(tramo + 1) % camino.length];
      bolas.push(kit.CS.circle(w / 2, 20).translate([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]));
    }
    return kit.CS.union(bolas);
  }
  const anillo = linea(margen).subtract(linea(margen + w));
  if (id === 'liso') return anillo;
  // Bloques: el anillo cortado en tramos iguales, como las fichas de los juegos de mesa.
  const n = s.radioCara > 28 ? 12 : 8;
  const L = s.radioCara * 3;
  const cunas: CrossSection[] = [];
  for (let i = 0; i < n; i++) {
    const a = Math.PI / 2 + (i * VUELTA) / n, m = (VUELTA / n) * 0.28;
    cunas.push(kit.poligono([[0, 0], [L * Math.cos(a - m), L * Math.sin(a - m)], [L * Math.cos(a + m), L * Math.sin(a + m)]]));
  }
  return anillo.intersect(kit.CS.union(cunas).translate([0, s.cy]));
}

const distancia = (a: Vec2, b: Vec2) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Parte del radio que queda libre dentro del laurel. */
export const HUECO_LAUREL = 0.64;

/** Corona de laurel abierta por arriba que cabe en un círculo de `radio` mm. */
export function perfilLaurel(kit: Kit, radio: number): CrossSection {
  const rTallo = radio * 0.8;
  const largo = radio * 0.33, ancho = Math.max(1.5, radio * 0.15);
  // Hoja: la parte común de dos círculos; la base queda en el origen y apunta hacia +x.
  const rHoja = (largo * largo + ancho * ancho) / (4 * ancho);
  const hoja = kit.circulo(rHoja, 0, rHoja - ancho / 2).intersect(kit.circulo(rHoja, 0, -(rHoja - ancho / 2))).translate([largo / 2, 0]);
  const DESDE = 12, HASTA = 128, PARES = 7; // grados desde abajo
  const tallo = Math.max(1, radio * 0.05);
  const piezas: CrossSection[] = [];
  const cuna: Vec2[] = [[0, 0]];
  for (let g = DESDE; g <= HASTA; g += 4) cuna.push([radio * 2 * Math.sin((g * Math.PI) / 180), -radio * 2 * Math.cos((g * Math.PI) / 180)]);
  piezas.push(kit.circulo(rTallo + tallo / 2).subtract(kit.circulo(rTallo - tallo / 2)).intersect(kit.poligono(cuna)));
  for (let i = 0; i < PARES; i++) {
    const g = DESDE + 4 + (i * (HASTA - DESDE - 6)) / (PARES - 1);
    const a = (g * Math.PI) / 180;
    const x = rTallo * Math.sin(a), y = -rTallo * Math.cos(a);
    if (i < PARES - 1) for (const lado of [-32, 32]) piezas.push(hoja.rotate(g + lado).translate([x, y]));
    else piezas.push(hoja.rotate(g + 8).translate([x, y])); // la hoja de la punta sigue el tallo
  }
  const rama = kit.CS.union(piezas);
  // Quita puntas de menos de 0,8 mm: la boquilla no puede hacerlas.
  return kit.CS.union([rama, rama.mirror([1, 0])]).intersect(kit.circulo(radio)).offset(-0.4, 'Round', 2, 24).offset(0.4, 'Round', 2, 24);
}

/** Muestra de cada adorno para las tarjetas de la interfaz. */
export function muestraAdorno(kit: Kit, id: Adorno): CrossSection {
  if (id === 'laurel') return perfilLaurel(kit, 25);
  if (id === 'estrellas') return kit.CS.union([kit.icono('estrella', 16).translate([-19, -2]), kit.icono('estrella', 16).translate([0, 3]), kit.icono('estrella', 16).translate([19, -2])]);
  return kit.vacio();
}
