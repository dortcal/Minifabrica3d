// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Dibujo plano (SVG, PNG…) preparado para darle volumen. Lógica pura, sin WASM ni navegador.
 *
 * A diferencia de la «imagen propia» (motor/imagen.ts), que solo distingue dibujo y fondo, aquí se
 * guardan la silueta y sus zonas de color, porque cada color puede tener su altura. La interfaz lee el
 * archivo en el navegador (app/editor/leerFigura.ts) y lo reduce a una rejilla que viaja como texto en
 * los parámetros del diseño.
 */
import { deflateSync, inflateSync } from 'fflate';
import { aBase64, deBase64 } from './imagen';

/** Lado máximo de la rejilla (con 240 px, una figura de 80 mm tiene 0,33 mm por píxel). */
export const LADO_MAXIMO_FIGURA = 240;
/** Más colores no se distinguen al imprimir y llenan el panel de controles. */
export const MAXIMO_ZONAS = 6;
/** Altura máxima de una zona, en escalones. */
export const NIVEL_MAXIMO = 4;
const PREFIJO = 'pf3dfig1';
const LONGITUD_MAXIMA = 160_000;

export interface Figura {
  ancho: number;
  alto: number;
  /** Colores del dibujo (#rrggbb), del que más ocupa al que menos. */
  colores: string[];
  /** Silueta con los huecos cerrados: 0 = fuera, 255 = dentro (intermedio en el borde). */
  llena: Uint8Array;
  /** Silueta con los huecos abiertos. */
  calada: Uint8Array;
  /** Índice en `colores` de cada píxel. */
  zona: Uint8Array;
}

// ---------- Guardar como texto ----------

export function codificarFigura(f: Figura): string {
  const n = f.ancho * f.alto;
  const bytes = new Uint8Array(n * 3);
  bytes.set(f.llena, 0);
  bytes.set(f.calada, n);
  bytes.set(f.zona, 2 * n);
  return [PREFIJO, f.ancho, f.alto, f.colores.map((c) => c.slice(1)).join('-'), aBase64(deflateSync(bytes, { level: 9 }))].join(':');
}

export interface CabeceraFigura { ancho: number; alto: number; colores: string[] }

/** Tamaño y colores sin descomprimir el dibujo (rápido: lo usan los rangos y la interfaz). */
export function cabeceraFigura(codigo: string): CabeceraFigura | null {
  if (typeof codigo !== 'string' || codigo.length > LONGITUD_MAXIMA) return null;
  const m = /^pf3dfig1:(\d{1,3}):(\d{1,3}):([0-9a-f]{6}(?:-[0-9a-f]{6})*):/.exec(codigo);
  if (!m) return null;
  const ancho = Number(m[1]), alto = Number(m[2]);
  const colores = m[3].split('-').map((c) => `#${c}`);
  const valido = (v: number) => v >= 2 && v <= LADO_MAXIMO_FIGURA;
  return valido(ancho) && valido(alto) && colores.length <= MAXIMO_ZONAS ? { ancho, alto, colores } : null;
}

const recientes = new Map<string, Figura | null>();

/** Lee el texto guardado. Nunca confía en él: si algo no cuadra devuelve null. */
export function decodificarFigura(codigo: string): Figura | null {
  const guardada = recientes.get(codigo);
  if (guardada !== undefined) return guardada;
  const f = leer(codigo);
  if (recientes.size >= 6) recientes.delete(recientes.keys().next().value!);
  recientes.set(codigo, f);
  return f;
}

function leer(codigo: string): Figura | null {
  const c = cabeceraFigura(codigo);
  if (!c) return null;
  const comprimido = deBase64(codigo.slice(codigo.lastIndexOf(':') + 1));
  if (!comprimido) return null;
  const n = c.ancho * c.alto;
  let bytes: Uint8Array;
  try {
    // El tamaño de salida está fijado: un archivo manipulado no puede llenar la memoria.
    bytes = inflateSync(comprimido, { out: new Uint8Array(n * 3) });
  } catch {
    return null;
  }
  if (bytes.length !== n * 3) return null;
  const zona = bytes.slice(2 * n);
  if (zona.some((z) => z >= c.colores.length)) return null;
  return { ...c, llena: bytes.slice(0, n), calada: bytes.slice(n, 2 * n), zona };
}

// ---------- De píxeles a figura ----------

export interface FiguraLeida {
  figura: Figura;
  /** Altura recomendada de cada zona (un dígito por color). */
  alturas: string;
  /** Zonas recomendadas para el segundo color (un dígito 0/1 por color). */
  segundo: string;
  /** Si conviene cerrar los huecos: sí en los dibujos hechos solo con líneas. */
  rellenar: boolean;
}

type RGB = [number, number, number];
/** Distancia de color aproximada a la percepción («redmean»): 0 = iguales, unos 765 = negro y blanco. */
export function distanciaColor(a: RGB, b: RGB): number {
  const r = (a[0] + b[0]) / 2, dr = a[0] - b[0], dg = a[1] - b[1], db = a[2] - b[2];
  return Math.sqrt((2 + r / 256) * dr * dr + 4 * dg * dg + (2 + (255 - r) / 256) * db * db);
}
const aHex = (c: RGB) => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
export const deHex = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;

/** Colores más cercanos que esto son la misma zona. */
const MISMO_COLOR = 75;
const FONDO_PARECIDO = 45;
const SIN_ZONA = 255;

/** Rellena hacia los píxeles sin zona la del vecino más cercano. */
function extender(zona: Uint8Array, ancho: number, alto: number, vale: (i: number) => boolean = () => true): void {
  const cola = new Int32Array(ancho * alto);
  let fin = 0;
  for (let i = 0; i < zona.length; i++) if (zona[i] !== SIN_ZONA) cola[fin++] = i;
  for (let k = 0; k < fin; k++) {
    const i = cola[k];
    vecinos(i, ancho, alto, (j) => {
      if (zona[j] !== SIN_ZONA || !vale(j)) return;
      zona[j] = zona[i];
      cola[fin++] = j;
    });
  }
}

function vecinos(i: number, ancho: number, alto: number, f: (j: number) => void): void {
  const x = i % ancho;
  if (x > 0) f(i - 1);
  if (x < ancho - 1) f(i + 1);
  if (i >= ancho) f(i - ancho);
  if (i < ancho * (alto - 1)) f(i + ancho);
}

/**
 * Píxeles RGBA → silueta y zonas de color, recortadas y reducidas a la rejilla.
 * Devuelve null si no hay ningún dibujo.
 *
 * El fondo es lo transparente o, si no hay transparencia, el color del borde. Solo cuenta como «fuera»
 * lo que se alcanza desde el borde: lo demás son huecos (el interior de un dibujo de líneas).
 */
export function figuraDePixeles(rgba: Uint8ClampedArray | Uint8Array, ancho: number, alto: number): FiguraLeida | null {
  const n = ancho * alto;
  const color = (i: number): RGB => {
    const a = rgba[i * 4 + 3] / 255;
    return [0, 1, 2].map((k) => rgba[i * 4 + k] * a + 255 * (1 - a)) as RGB;
  };
  let transparentes = 0;
  for (let i = 0; i < n; i++) if (rgba[i * 4 + 3] < 128) transparentes++;
  const conTransparencia = transparentes > n * 0.005;
  const borde: number[] = [];
  for (let x = 0; x < ancho; x++) borde.push(x, (alto - 1) * ancho + x);
  for (let y = 0; y < alto; y++) borde.push(y * ancho, y * ancho + ancho - 1);
  const colorFondo: RGB = conTransparencia ? [255, 255, 255] : masFrecuente(borde.map(color));

  // 0 = tinta, 1 = parece fondo, 2 = fuera (fondo que llega hasta el borde).
  const tipo = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    if (conTransparencia ? rgba[i * 4 + 3] < 128 : distanciaColor(color(i), colorFondo) < FONDO_PARECIDO) tipo[i] = 1;
  }
  const cola: number[] = [];
  const marcar = (i: number) => { if (tipo[i] === 1) { tipo[i] = 2; cola.push(i); } };
  borde.forEach(marcar);
  while (cola.length) vecinos(cola.pop()!, ancho, alto, marcar);

  let x0 = ancho, y0 = alto, x1 = -1, y1 = -1, tinta = 0, hueco = 0;
  for (let i = 0; i < n; i++) {
    if (tipo[i] === 2) continue;
    if (tipo[i] === 1) hueco++; else tinta++;
    const x = i % ancho, y = (i - x) / ancho;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  if (tinta < 20 || x1 - x0 < 4 || y1 - y0 < 4) return null;

  // Zonas: los colores se deciden con los píxeles lisos; los del suavizado de los bordes, que mezclan
  // dos colores, toman el de su vecino (si no, saldría una zona falsa alrededor de cada línea).
  const zona = new Uint8Array(n).fill(SIN_ZONA);
  const lisos: number[] = [];
  for (let i = 0; i < n; i++) {
    if (tipo[i] !== 0) continue;
    const c = color(i);
    let liso = true;
    vecinos(i, ancho, alto, (j) => { if (tipo[j] === 0 && liso && distanciaColor(c, color(j)) > 24) liso = false; });
    if (liso) lisos.push(i);
  }
  const conHuecos = hueco > 0;
  let paleta = agrupar(lisos.length ? lisos.map(color) : [color(tipo.indexOf(0))], conHuecos ? MAXIMO_ZONAS - 1 : MAXIMO_ZONAS);
  const cercano = (c: RGB) => paleta.reduce((m, p, k) => (distanciaColor(c, p) < distanciaColor(c, paleta[m]) ? k : m), 0);
  for (const i of lisos) zona[i] = cercano(color(i));
  extender(zona, ancho, alto, (j) => tipo[j] === 0);
  for (let i = 0; i < n; i++) if (tipo[i] === 0 && zona[i] === SIN_ZONA) zona[i] = cercano(color(i));
  if (conHuecos) {
    // El hueco es una zona más; si ya hay un color casi igual al del fondo, se une a él.
    let k = cercano(colorFondo);
    if (distanciaColor(paleta[k], colorFondo) >= MISMO_COLOR) { paleta = [...paleta, colorFondo]; k = paleta.length - 1; }
    for (let i = 0; i < n; i++) if (tipo[i] === 1) zona[i] = k;
  }

  // Reducción: la silueta, por media de áreas (borde suave); la zona, por mayoría.
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1;
  const escala = Math.min(1, LADO_MAXIMO_FIGURA / Math.max(cw, ch));
  const fw = Math.max(2, Math.round(cw * escala)), fh = Math.max(2, Math.round(ch * escala));
  const llena = new Uint8Array(fw * fh), calada = new Uint8Array(fw * fh), zonas = new Uint8Array(fw * fh).fill(SIN_ZONA);
  const area = Array.from(paleta, () => 0);
  for (let fy = 0; fy < fh; fy++) {
    const ya = y0 + Math.floor((fy * ch) / fh), yb = Math.max(ya + 1, y0 + Math.floor(((fy + 1) * ch) / fh));
    for (let fx = 0; fx < fw; fx++) {
      const xa = x0 + Math.floor((fx * cw) / fw), xb = Math.max(xa + 1, x0 + Math.floor(((fx + 1) * cw) / fw));
      let dentro = 0, conTinta = 0;
      const votos = Array.from(paleta, () => 0);
      for (let y = ya; y < yb; y++) for (let x = xa; x < xb; x++) {
        const i = y * ancho + x;
        if (tipo[i] === 2) continue;
        dentro++;
        if (tipo[i] === 0) conTinta++;
        votos[zona[i]]++;
      }
      const k = fy * fw + fx, total = (xb - xa) * (yb - ya);
      llena[k] = Math.round((255 * dentro) / total);
      calada[k] = Math.round((255 * conTinta) / total);
      if (dentro === 0) continue;
      zonas[k] = votos.indexOf(Math.max(...votos));
      area[zonas[k]]++;
    }
  }
  extender(zonas, fw, fh);

  // Las zonas se numeran de mayor a menor; las que no han sobrevivido a la reducción desaparecen.
  const orden = area.map((a, k) => ({ a, k })).filter((z) => z.a > 0).sort((p, q) => q.a - p.a).map((z) => z.k);
  for (let i = 0; i < zonas.length; i++) zonas[i] = orden.indexOf(zonas[i]);
  const colores = orden.map((k) => aHex(paleta[k]));
  return {
    figura: { ancho: fw, alto: fh, colores, llena, calada, zona: zonas },
    alturas: alturasRecomendadas(colores.length),
    segundo: segundoRecomendado(colores),
    rellenar: hueco > tinta * 0.5,
  };
}

function masFrecuente(cs: RGB[]): RGB {
  return agrupar(cs, 1)[0];
}

/** Hasta `maximo` colores representativos: se cuentan en cubos y se unen los parecidos. */
function agrupar(cs: RGB[], maximo: number): RGB[] {
  const cubos = new Map<number, { n: number; suma: RGB }>();
  for (const c of cs) {
    const clave = ((c[0] >> 4) << 8) | ((c[1] >> 4) << 4) | (c[2] >> 4);
    const q = cubos.get(clave) ?? { n: 0, suma: [0, 0, 0] };
    q.n++;
    for (let k = 0; k < 3; k++) q.suma[k] += c[k];
    cubos.set(clave, q);
  }
  const grupos: { n: number; suma: RGB; centro: RGB }[] = [];
  for (const q of [...cubos.values()].sort((a, b) => b.n - a.n)) {
    const c = q.suma.map((s) => s / q.n) as RGB;
    const g = grupos.find((x) => distanciaColor(x.centro, c) < MISMO_COLOR);
    if (!g) { grupos.push({ n: q.n, suma: q.suma, centro: c }); continue; }
    g.n += q.n;
    g.suma = g.suma.map((s, k) => s + q.suma[k]) as RGB;
  }
  const minimo = cs.length * 0.002;
  return grupos.sort((a, b) => b.n - a.n).filter((g, k) => k === 0 || g.n >= minimo).slice(0, maximo).map((g) => g.suma.map((s) => s / g.n) as RGB);
}

/** Lo que más ocupa queda debajo; los detalles pequeños (ojos, boca, líneas) sobresalen. */
export const alturasRecomendadas = (zonas: number) =>
  Array.from({ length: zonas }, (_, k) => Math.min(k, NIVEL_MAXIMO)).join('');

/**
 * Segundo color: las zonas oscuras (ojos, boca, líneas), que son las que dan expresión. Si el dibujo no
 * tiene, o ya es oscuro, las que más se parecen al color más distinto del principal.
 */
export function segundoRecomendado(colores: string[]): string {
  const cs = colores.map(deHex);
  const oscuro = (c: RGB) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2] < 80;
  if (!oscuro(cs[0]) && cs.some(oscuro)) return cs.map((c) => (oscuro(c) ? '1' : '0')).join('');
  const lejano = cs.reduce((m, c) => (distanciaColor(c, cs[0]) > distanciaColor(m, cs[0]) ? c : m), cs[0]);
  return cs.map((c) => (distanciaColor(c, lejano) < distanciaColor(c, cs[0]) ? '1' : '0')).join('');
}

/** Dígito de una zona en un texto como «0123»; lo que falte o no valga cuenta como 0. */
export function digito(texto: string, k: number, maximo: number): number {
  const v = Number(texto[k] ?? 0);
  return Number.isInteger(v) ? Math.min(maximo, Math.max(0, v)) : 0;
}

// ---------- Silueta lista para fabricar ----------

export interface SiluetaLista {
  /** Cobertura 0–255, ya de una sola pieza. */
  cobertura: Uint8Array;
  /** Uniones añadidas entre partes sueltas. */
  puentes: number;
  /** Trocitos quitados por ser demasiado pequeños. */
  motas: number;
}

const DENTRO = 128;
const GROSOR_PUENTE = 3.2;
const AREA_MOTA = 3;

/** Etiqueta los trozos separados (vecindad de 4). Devuelve la etiqueta de cada píxel (-1 fuera) y las áreas. */
function trozos(c: Uint8Array, ancho: number, alto: number): { etiqueta: Int32Array; areas: number[] } {
  const etiqueta = new Int32Array(c.length).fill(-1);
  const areas: number[] = [];
  for (let s = 0; s < c.length; s++) {
    if (c[s] < DENTRO || etiqueta[s] >= 0) continue;
    const id = areas.length;
    let area = 0;
    const pila = [s];
    etiqueta[s] = id;
    while (pila.length) {
      const i = pila.pop()!;
      area++;
      vecinos(i, ancho, alto, (j) => { if (c[j] >= DENTRO && etiqueta[j] < 0) { etiqueta[j] = id; pila.push(j); } });
    }
    areas.push(area);
  }
  return { etiqueta, areas };
}

/**
 * Quita motas y une las partes sueltas con un puente por el camino más corto: una figura en varios
 * trozos se caería al despegarla. `mmPorPx` es la escala.
 */
export function prepararSilueta(cobertura: Uint8Array, ancho: number, alto: number, mmPorPx: number): SiluetaLista {
  const c = cobertura.slice();
  let { etiqueta, areas } = trozos(c, ancho, alto);
  if (areas.length <= 1) return { cobertura: c, puentes: 0, motas: 0 };
  const mayor = Math.max(...areas);
  const minimo = Math.max(AREA_MOTA / mmPorPx ** 2, mayor * 0.002);
  let motas = 0;
  areas.forEach((a) => { if (a < minimo) motas++; });
  for (let i = 0; i < c.length; i++) if (etiqueta[i] >= 0 && areas[etiqueta[i]] < minimo) c[i] = 0;

  let puentes = 0;
  const r = Math.max(1, GROSOR_PUENTE / 2 / mmPorPx);
  for (let vuelta = 0; vuelta < 60; vuelta++) {
    ({ etiqueta, areas } = trozos(c, ancho, alto));
    if (areas.length <= 1) break;
    const principal = areas.indexOf(Math.max(...areas));
    // Búsqueda en anchura desde la parte principal hasta el primer píxel de otra.
    const origen = new Int32Array(c.length).fill(-1);
    const cola = new Int32Array(c.length);
    let fin = 0;
    for (let i = 0; i < c.length; i++) if (etiqueta[i] === principal) { origen[i] = i; cola[fin++] = i; }
    let desde = -1, hasta = -1;
    for (let k = 0; k < fin && hasta < 0; k++) {
      const i = cola[k];
      vecinos(i, ancho, alto, (j) => {
        if (origen[j] >= 0 || hasta >= 0) return;
        origen[j] = origen[i];
        if (etiqueta[j] >= 0) { desde = origen[i]; hasta = j; }
        cola[fin++] = j;
      });
    }
    if (hasta < 0) break;
    trazar(c, ancho, alto, desde, hasta, r);
    puentes++;
  }
  return { cobertura: c, puentes, motas };
}

/** Pinta una barra de radio `r` píxeles entre dos píxeles, metida un poco en los dos extremos. */
function trazar(c: Uint8Array, ancho: number, alto: number, a: number, b: number, r: number): void {
  let ax = a % ancho, ay = Math.floor(a / ancho), bx = b % ancho, by = Math.floor(b / ancho);
  const largo = Math.hypot(bx - ax, by - ay) || 1;
  const ux = (bx - ax) / largo, uy = (by - ay) / largo;
  ax -= ux * r; ay -= uy * r; bx += ux * r; by += uy * r;
  const total = largo + 2 * r;
  for (let y = Math.max(0, Math.floor(Math.min(ay, by) - r - 1)); y <= Math.min(alto - 1, Math.max(ay, by) + r + 1); y++) {
    for (let x = Math.max(0, Math.floor(Math.min(ax, bx) - r - 1)); x <= Math.min(ancho - 1, Math.max(ax, bx) + r + 1); x++) {
      const t = Math.min(total, Math.max(0, (x - ax) * ux + (y - ay) * uy));
      const d = Math.hypot(x - ax - ux * t, y - ay - uy * t);
      c[y * ancho + x] = Math.max(c[y * ancho + x], Math.round(255 * Math.min(1, Math.max(0, r - d + 0.5))));
    }
  }
}

/** Máscara (0–255) de los píxeles cuya zona cumple `vale`, con el borde suavizado. */
export function mascaraZonas(f: Figura, vale: (zona: number) => boolean): Uint8Array {
  const { ancho, alto } = f;
  const m = new Float32Array(ancho * alto);
  for (let i = 0; i < m.length; i++) m[i] = vale(f.zona[i]) ? 255 : 0;
  const t = new Float32Array(m.length);
  // Dos pasadas de un filtro 1-2-1: quitan el diente de sierra sin borrar líneas de dos píxeles.
  for (let v = 0; v < 2; v++) {
    for (let y = 0; y < alto; y++) for (let x = 0; x < ancho; x++) {
      const i = y * ancho + x;
      t[i] = (m[x > 0 ? i - 1 : i] + 2 * m[i] + m[x < ancho - 1 ? i + 1 : i]) / 4;
    }
    for (let y = 0; y < alto; y++) for (let x = 0; x < ancho; x++) {
      const i = y * ancho + x;
      m[i] = (t[y > 0 ? i - ancho : i] + 2 * t[i] + t[y < alto - 1 ? i + ancho : i]) / 4;
    }
  }
  return Uint8Array.from(m, Math.round);
}
