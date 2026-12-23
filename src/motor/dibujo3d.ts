// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * De un dibujo plano a una figura con volumen, y su peana.
 *
 * Todo se imprime TUMBADO, con la cara plana en la cama: así ningún dibujo, tenga los brazos que tenga,
 * necesita soportes. Para verlo de pie, la figura lleva abajo una pestaña que encaja en la ranura de una
 * peana aparte. Por eso el diseño puede tener varias piezas, y `montaje` dice cómo se colocan.
 *
 * Coordenadas de la figura: x a la derecha, y hacia arriba en el dibujo, z hacia quien la mira.
 */
import type { CrossSection, Manifold } from 'manifold-3d';
import { contornosImagen } from './imagen';
import { inflar, mallaInflada, type Inflado } from './inflar';
import { digito, mascaraZonas, NIVEL_MAXIMO, prepararSilueta, type Figura, type SiluetaLista } from './figura';
import type { Kit, SolidoGuardado } from './kit';
import type { PiezaMontada, Vec2 } from './tipos';

export const ESTILOS_VOLUMEN = ['inflado', 'pisos', 'liso'] as const;
export type EstiloVolumen = (typeof ESTILOS_VOLUMEN)[number];

/** Grosor del canto de una figura inflada (mm). */
export const CANTO = 2;
/** Pestaña que entra en la peana (mm): lo que baja y su grosor en una pieza y en cada mitad. */
export const PESTANA = { largo: 6, grosor: 3, grosorMitad: 2 };
/** Holgura por cada lado de la ranura (mm). */
export const HOLGURA = 0.2;
/** Separación entre piezas en la cama (mm). */
export const SEPARACION = 6;

export interface OpcionesFigura {
  estilo: EstiloVolumen;
  /** Lado mayor del dibujo (mm). */
  tamano: number;
  /** Lo que se infla por encima del canto (mm). Solo en «inflado». */
  volumen: number;
  /** Grosor de la base (mm). En «pisos» y «liso». */
  grosor: number;
  /** Lo que sube cada escalón de color (mm). */
  escalon: number;
  /** Altura (0–4) y segundo color (0/1) de cada zona: un dígito por zona. */
  alturas: string;
  segundo: string;
  rellenar: boolean;
}

export interface FiguraConVolumen {
  /** Parte de delante, con los colores en relieve. */
  delante: Manifold;
  silueta: CrossSection;
  /** Zonas del segundo color, vistas desde arriba. */
  segundo: CrossSection;
  /** Zonas en relieve, para comprobar que no son demasiado finas. */
  relieve: CrossSection;
  preparada: SiluetaLista;
  /** La mitad de detrás (sin relieve), ya reflejada para imprimirla con la cara plana abajo. */
  detras: () => Manifold;
}

// Inflar es lo más caro y no depende de la altura ni de los colores: se recuerda lo último.
const inflados = new WeakMap<Figura, Map<string, { preparada: SiluetaLista; inflado: Inflado }>>();

function siluetaInflada(f: Figura, rellenar: boolean, escala: number) {
  const guardados = inflados.get(f) ?? new Map<string, { preparada: SiluetaLista; inflado: Inflado }>();
  inflados.set(f, guardados);
  const clave = `${rellenar}|${escala}`;
  let r = guardados.get(clave);
  if (!r) {
    const preparada = prepararSilueta(rellenar ? f.llena : f.calada, f.ancho, f.alto, escala);
    r = { preparada, inflado: inflar(preparada.cobertura, f.ancho, f.alto) };
    if (guardados.size >= 4) guardados.delete(guardados.keys().next().value!);
    guardados.set(clave, r);
  }
  return r;
}

let ultima: { f: Figura; receta: string; base: SolidoGuardado; delante: SolidoGuardado } | null = null;

export function construirFigura(kit: Kit, f: Figura, o: OpcionesFigura): FiguraConVolumen {
  const escala = o.tamano / Math.max(f.ancho, f.alto);
  const { preparada, inflado } = siluetaInflada(f, o.rellenar, escala);
  const perfil = (cobertura: Uint8Array) => {
    const c = contornosImagen({ ancho: f.ancho, alto: f.alto, tinta: cobertura }, 50, false);
    return c.length ? kit.poligonoOrientado(c).scale([escala, escala]).simplify(0.03) : kit.vacio();
  };
  const silueta = perfil(preparada.cobertura);
  /** Zonas que cumplen `vale`, sin los trazos y motas que la impresora no puede hacer. */
  const zonas = (vale: (z: number) => boolean) => {
    const p = perfil(mascaraZonas(f, vale));
    if (p.isEmpty()) return p;
    const limpias = p.offset(-0.2, 'Round', 2, 16).offset(0.2, 'Round', 2, 16).intersect(silueta).decompose().filter((t) => t.area() >= 0.5);
    return limpias.length ? kit.CS.union(limpias).simplify(0.02) : kit.vacio();
  };

  const lisa = o.estilo !== 'inflado';
  const cuerpo = (): Manifold => {
    if (lisa) return kit.extruir(silueta, o.grosor);
    const m = mallaInflada(inflado, escala, CANTO, o.volumen);
    return kit.solidoDeMalla(m.vertices, m.triangulos);
  };
  /** Volver a hacer la figura cuesta medio segundo: si no ha cambiado (p. ej. al escribir el nombre), se reutiliza. */
  const receta = [o.estilo, o.tamano, o.volumen, o.grosor, o.escalon, o.alturas, o.rellenar].join('|');
  const hecha = ultima?.f === f && ultima.receta === receta ? ultima : null;
  const base = hecha ? kit.recuperar(hecha.base) : cuerpo();

  // Cada piso contiene a los de encima: nunca queda nada en el aire.
  const partes = [base];
  let relieve = kit.vacio();
  if (o.estilo !== 'liso') {
    for (let nivel = 1; nivel <= NIVEL_MAXIMO; nivel++) {
      const p = zonas((z) => digito(o.alturas, z, NIVEL_MAXIMO) >= nivel);
      if (p.isEmpty()) break;
      if (nivel === 1) relieve = p;
      if (hecha) break;
      const alto = o.escalon * nivel;
      partes.push(lisa ? kit.extruir(p, o.grosor + alto) : kit.estirar(base, CANTO / 2, alto).intersect(p.extrude(200)));
    }
  }
  const delante = hecha ? kit.recuperar(hecha.delante) : kit.M.union(partes);
  if (!hecha) ultima = { f, receta, base: kit.guardar(base), delante: kit.guardar(delante) };
  return {
    delante, silueta, relieve, preparada,
    segundo: zonas((z) => digito(o.segundo, z, 1) === 1),
    detras: () => base.mirror([1, 0, 0]),
  };
}

// ---------- De pie: pestaña y peana ----------

export interface Pestana {
  perfil: CrossSection;
  /** Centro y ancho (mm) de la parte que entra en la ranura. */
  x: number;
  ancho: number;
  /** Altura del dibujo a la que queda la superficie de la peana. */
  suelo: number;
}

/** Pestaña que une los pies de la figura (uno, dos o cuatro) y baja hasta la ranura. `suelo`: el punto más bajo de la figura. */
export function crearPestana(kit: Kit, silueta: CrossSection, suelo: number): Pestana {
  const b = silueta.bounds();
  const union = Math.max(3, (b.max[1] - suelo) * 0.06);
  const rect = (x0: number, y0: number, x1: number, y1: number) => kit.CS.square([x1 - x0, y1 - y0]).translate([x0, y0]);
  const pies = silueta.intersect(rect(b.min[0] - 5, suelo - 5, b.max[0] + 5, suelo + union));
  const p = pies.bounds();
  const x = (p.min[0] + p.max[0]) / 2;
  const ancho = Math.max(12, p.max[0] - p.min[0]);
  // Un collar de 2 mm alrededor de cada pie: aunque el pie acabe en punta, la unión es ancha.
  const collar = pies.offset(2, 'Round', 2, 32).intersect(rect(x - ancho / 2, suelo - 0.5, x + ancho / 2, suelo + union));
  const lengua = rect(x - ancho / 2, suelo - PESTANA.largo, x + ancho / 2, suelo + 0.02);
  return { perfil: kit.CS.union([collar, lengua]), x, ancho, suelo };
}

export interface MedidasPeana { ancho: number; fondo: number; alto: number }
const MARGEN_PEANA = 7;
export const RADIO_PEANA = 6;

/** Fondo de la peana: crece con la figura para que no se vuelque. */
export const fondoPeana = (altoFigura: number, profundidad: number) => Math.max(24, altoFigura * 0.4, profundidad + 8);
/** Ancho máximo que puede llegar a tener la peana de una figura (para saber si cabe en la cama). */
export const anchoMaximoPeana = (anchoFigura: number) => Math.max(30, anchoFigura + 2 * MARGEN_PEANA);

export interface PeanaRanurada extends MedidasPeana {
  solido: Manifold;
  /** El cuerpo hinchado `mas` mm, para cortar el relieve del nombre. */
  hinchado: (mas: number) => Manifold;
  /** Centro de la ranura respecto al de la peana (mm). */
  ranura: Vec2;
}

/**
 * Peana con ranura, centrada en el origen. El frente mira a −y. `dosMitades`: la figura es simétrica por
 * delante y por detrás; si no, pesa hacia delante y la ranura se retrasa para compensarlo.
 */
export function crearPeana(
  kit: Kit, o: { silueta: CrossSection; pestana: Pestana; profundidad: number; grosorPestana: number; dosMitades: boolean; alto: number },
): PeanaRanurada {
  const b = o.silueta.bounds();
  const { pestana } = o;
  const peso = centroide(o.silueta)[0];
  const ancho = Math.min(anchoMaximoPeana(b.max[0] - b.min[0]), Math.max(30, pestana.ancho + 2 * MARGEN_PEANA + Math.abs(peso - pestana.x)));
  const fondo = fondoPeana(b.max[1] - b.min[1], o.profundidad);
  // El centro queda entre los pies y el centro de la figura, sin que la ranura se acerque al borde.
  const libre = Math.max(0, ancho / 2 - MARGEN_PEANA - pestana.ancho / 2);
  const rx = Math.min(libre, Math.max(-libre, (pestana.x - peso) / 2));
  const g = o.grosorPestana / 2 + HOLGURA;
  const ry = o.dosMitades ? 0 : Math.min(fondo / 2 - 4 - g, o.profundidad * 0.4 - o.grosorPestana / 2);
  const hinchado = (mas: number) => kit.extruir(kit.rectanguloRedondeado(ancho + 2 * mas, fondo + 2 * mas, RADIO_PEANA + mas), o.alto);
  const hueco = kit.CS.square([pestana.ancho + 2 * HOLGURA, 2 * g], true).translate([rx, ry]);
  const solido = hinchado(0).subtract(kit.extruir(hueco, 50, o.alto - PESTANA.largo - 0.4));
  return { solido, hinchado, ranura: [rx, ry], ancho, fondo, alto: o.alto };
}

function centroide(cs: CrossSection): Vec2 {
  let a = 0, x = 0, y = 0;
  for (const p of cs.toPolygons()) {
    for (let i = 0; i < p.length; i++) {
      const [x1, y1] = p[i], [x2, y2] = p[(i + 1) % p.length], c = x1 * y2 - x2 * y1;
      a += c; x += (x1 + x2) * c; y += (y1 + y2) * c;
    }
  }
  return a ? [x / (3 * a), y / (3 * a)] : [0, 0];
}

// ---------- Colocación en la cama ----------

export interface Reparto { ancho: number; alto: number; centros: Vec2[] }

/** Reparte rectángulos en la cama: las figuras en fila o en columna y la peana (la última) al lado o debajo. */
export function repartir(figuras: Vec2[], peana?: Vec2): Reparto {
  const fila = (cajas: Vec2[], eje: 0 | 1): { tam: Vec2; centros: Vec2[] } => {
    const otro = (1 - eje) as 0 | 1;
    const largo = cajas.reduce((s, c) => s + c[eje], 0) + SEPARACION * (cajas.length - 1);
    let t = -largo / 2;
    const centros = cajas.map((c) => {
      const p: Vec2 = [0, 0];
      p[eje] = t + c[eje] / 2;
      t += c[eje] + SEPARACION;
      return p;
    });
    const tam: Vec2 = [0, 0];
    tam[eje] = largo;
    tam[otro] = Math.max(...cajas.map((c) => c[otro]));
    return { tam, centros };
  };
  const opciones: Reparto[] = [];
  for (const a of [0, 1] as const) {
    const f = fila(figuras, a);
    if (!peana) { opciones.push({ ancho: f.tam[0], alto: f.tam[1], centros: f.centros }); continue; }
    for (const b of [0, 1] as const) {
      // En y, la peana va debajo de la figura (delante en la cama).
      const g = fila(b === 1 ? [peana, f.tam] : [f.tam, peana], b);
      const [cf, cp] = b === 1 ? [g.centros[1], g.centros[0]] : g.centros;
      opciones.push({ ancho: g.tam[0], alto: g.tam[1], centros: [...f.centros.map((c): Vec2 => [c[0] + cf[0], c[1] + cf[1]]), cp] });
    }
  }
  return opciones.reduce((m, o) => (Math.max(o.ancho, o.alto) < Math.max(m.ancho, m.alto) - 1e-6 ? o : m));
}

const DE_FRENTE = [1, 0, 0, 0, 0, -1, 0, 1, 0] as const;
const DE_ESPALDAS = [-1, 0, 0, 0, 0, 1, 0, 1, 0] as const;
export const SIN_GIRO = [1, 0, 0, 0, 1, 0, 0, 0, 1] as const;

/**
 * Pone de pie una pieza tumbada: el punto (x, y) de la cama queda en el eje, a la altura `z`, y su cara
 * plana en el plano y = `plano`.
 */
export function ponerDePie(caja: PiezaMontada['caja'], [x, y]: Vec2, destino: { x: number; z: number; plano: number }, lado: 'delante' | 'detras'): PiezaMontada {
  const f = lado === 'delante';
  return { caja, giro: f ? DE_FRENTE : DE_ESPALDAS, mover: [destino.x + (f ? -x : x), destino.plano, destino.z - y] };
}
