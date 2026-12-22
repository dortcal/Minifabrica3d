// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Imagen propia del alumno convertida en dibujo imprimible (lógica pura, sin WASM ni navegador).
 *
 * La interfaz lee el archivo (PNG, JPG, SVG…) en el propio navegador y lo reduce a una rejilla
 * pequeña de «tinta» (0 = fondo, 255 = dibujo). Esa rejilla se guarda como texto dentro de los
 * parámetros del diseño, así viaja al motor, a «Mis diseños» y al archivo .pf3d.json sin enviar
 * nada fuera del equipo. El motor la convierte en contornos con «marching squares»: la línea que
 * separa dibujo y fondo, interpolada entre píxeles para que los bordes salgan suaves.
 */
import type { Contorno } from './tipos';

/** Lado máximo de la rejilla en píxeles (con 160 px, un dibujo de 20 mm tiene 0,125 mm por píxel). */
export const LADO_MAXIMO_IMAGEN = 160;
const PREFIJO = 'pf3dimg1';

export interface RejillaImagen {
  ancho: number;
  alto: number;
  /** Tinta por píxel, fila a fila desde arriba: 0 = fondo, 255 = dibujo. */
  tinta: Uint8Array;
}

// ---------- Guardar como texto ----------

const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function aBase64(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const n = (bytes[i] << 16) | ((bytes[i + 1] ?? 0) << 8) | (bytes[i + 2] ?? 0);
    s += B64[(n >> 18) & 63] + B64[(n >> 12) & 63];
    s += i + 1 < bytes.length ? B64[(n >> 6) & 63] : '=';
    s += i + 2 < bytes.length ? B64[n & 63] : '=';
  }
  return s;
}

export function deBase64(s: string): Uint8Array | null {
  if (s.length % 4 !== 0 || !/^[A-Za-z0-9+/]*={0,2}$/.test(s)) return null;
  const relleno = s.endsWith('==') ? 2 : s.endsWith('=') ? 1 : 0;
  const bytes = new Uint8Array((s.length / 4) * 3 - relleno);
  let k = 0;
  for (let i = 0; i < s.length; i += 4) {
    const v = [0, 1, 2, 3].map((j) => (s[i + j] === '=' ? 0 : B64.indexOf(s[i + j])));
    const n = (v[0] << 18) | (v[1] << 12) | (v[2] << 6) | v[3];
    for (const b of [(n >> 16) & 255, (n >> 8) & 255, n & 255]) if (k < bytes.length) bytes[k++] = b;
  }
  return bytes;
}

/** Texto que se guarda en los parámetros: «pf3dimg1:ancho:alto:base64». */
export function codificarImagen(r: RejillaImagen): string {
  return `${PREFIJO}:${r.ancho}:${r.alto}:${aBase64(r.tinta)}`;
}

/** Lee el texto guardado. Nunca confía en él: si algo no cuadra devuelve null. */
export function decodificarImagen(codigo: string): RejillaImagen | null {
  if (typeof codigo !== 'string' || codigo.length > 60_000) return null;
  const partes = codigo.split(':');
  if (partes.length !== 4 || partes[0] !== PREFIJO) return null;
  const ancho = Number(partes[1]), alto = Number(partes[2]);
  const valido = (n: number) => Number.isInteger(n) && n >= 2 && n <= LADO_MAXIMO_IMAGEN;
  if (!valido(ancho) || !valido(alto)) return null;
  const tinta = deBase64(partes[3]);
  if (!tinta || tinta.length !== ancho * alto) return null;
  return { ancho, alto, tinta };
}

// ---------- Ajustes ----------

/**
 * `nivel` (5–95) es el deslizador «Cuánto dibujo»: cuanto más alto, más píxeles cuentan como
 * dibujo. Devuelve el umbral de tinta (con medio punto para no caer nunca justo en un valor).
 */
export const umbralDeNivel = (nivel: number) => Math.round(255 * (1 - nivel / 100)) + 0.5;

/** Nivel inicial recomendado con el método de Otsu (separa mejor dibujo y fondo). */
export function nivelRecomendado(tinta: Uint8Array): number {
  const hist = new Float64Array(256);
  for (const v of tinta) hist[v]++;
  const total = tinta.length;
  let suma = 0;
  for (let i = 0; i < 256; i++) suma += i * hist[i];
  let sumaB = 0, pesoB = 0, mejor = 0, umbral = 128;
  for (let t = 0; t < 256; t++) {
    pesoB += hist[t];
    if (pesoB === 0) continue;
    const pesoF = total - pesoB;
    if (pesoF === 0) break;
    sumaB += t * hist[t];
    const mB = sumaB / pesoB, mF = (suma - sumaB) / pesoF;
    const entre = pesoB * pesoF * (mB - mF) ** 2;
    if (entre > mejor) { mejor = entre; umbral = t; }
  }
  return Math.min(95, Math.max(5, Math.round(100 * (1 - (umbral + 0.5) / 255))));
}

/** Fracción de píxeles que cuentan como dibujo con estos ajustes (0–1). */
export function fraccionDibujo(r: RejillaImagen, nivel: number, invertir: boolean): number {
  const u = umbralDeNivel(nivel);
  let n = 0;
  for (const v of r.tinta) if ((invertir ? 255 - v : v) >= u) n++;
  return n / r.tinta.length;
}

// ---------- Contornos ----------

/**
 * Contornos del dibujo en píxeles, con y hacia arriba (fila 0 de la imagen = arriba).
 * Orientación lista para la regla «Positive» de Manifold: exteriores en sentido antihorario y
 * huecos en sentido horario (el dibujo siempre queda a la izquierda del recorrido).
 */
export function contornosImagen(r: RejillaImagen, nivel: number, invertir: boolean): Contorno[] {
  const u = umbralDeNivel(nivel);
  // Rejilla con un borde de fondo alrededor: así todos los contornos se cierran.
  const W = r.ancho + 2, H = r.alto + 2;
  const v = new Float32Array(W * H);
  for (let fila = 0; fila < r.alto; fila++) {
    for (let col = 0; col < r.ancho; col++) {
      const t = r.tinta[fila * r.ancho + col];
      // j crece hacia arriba: la fila 0 de la imagen es la de más arriba.
      v[(r.alto - fila) * W + (col + 1)] = invertir ? 255 - t : t;
    }
  }
  const val = (i: number, j: number) => v[j * W + i];
  const dentro = (i: number, j: number) => val(i, j) >= u;

  // Cada cruce se identifica por la arista donde está: horizontales (i,j)-(i+1,j) y verticales (i,j)-(i,j+1).
  const claveH = (i: number, j: number) => (j * W + i) * 2;
  const claveV = (i: number, j: number) => (j * W + i) * 2 + 1;
  const punto = (clave: number): [number, number] => {
    const base = clave >> 1, i = base % W, j = (base - i) / W;
    const [i2, j2] = clave & 1 ? [i, j + 1] : [i + 1, j];
    const a = val(i, j), b = val(i2, j2);
    const t = (u - a) / (b - a);
    // Coordenadas sin el borde añadido (centros de píxel en enteros).
    return [i - 1 + t * (i2 - i), j - 1 + t * (j2 - j)];
  };

  const siguiente = new Map<number, number>();
  for (let j = 0; j < H - 1; j++) {
    for (let i = 0; i < W - 1; i++) {
      // Esquinas en sentido antihorario: abajo-izq, abajo-der, arriba-der, arriba-izq.
      const esq = [dentro(i, j), dentro(i + 1, j), dentro(i + 1, j + 1), dentro(i, j + 1)];
      if (esq[0] === esq[1] && esq[1] === esq[2] && esq[2] === esq[3]) continue;
      // Aristas en el mismo orden: abajo, derecha, arriba, izquierda.
      const aristas = [claveH(i, j), claveV(i + 1, j), claveH(i, j + 1), claveV(i, j)];
      const cruces: { clave: number; sale: boolean }[] = [];
      for (let k = 0; k < 4; k++) {
        if (esq[k] !== esq[(k + 1) % 4]) cruces.push({ clave: aristas[k], sale: esq[k] });
      }
      // El segmento va de una arista donde se sale del dibujo a una donde se entra: así el dibujo
      // queda a la izquierda. En las celdas ambiguas (dos esquinas opuestas) decide el centro.
      const centro = (val(i, j) + val(i + 1, j) + val(i + 1, j + 1) + val(i, j + 1)) / 4 >= u;
      cruces.forEach((c, k) => {
        if (!c.sale) return;
        const n = cruces.length;
        const destino = n === 2 || centro ? cruces[(k + 1) % n] : cruces[(k + n - 1) % n];
        siguiente.set(c.clave, destino.clave);
      });
    }
  }

  const contornos: Contorno[] = [];
  const visto = new Set<number>();
  for (const inicio of siguiente.keys()) {
    if (visto.has(inicio)) continue;
    const c: Contorno = [];
    let k: number | undefined = inicio;
    while (k !== undefined && !visto.has(k)) {
      visto.add(k);
      c.push(punto(k));
      k = siguiente.get(k);
    }
    if (c.length >= 3) contornos.push(c);
  }
  return contornos;
}

// Las mismas imágenes se reconstruyen en cada cambio de otro control: se guardan los últimos contornos.
const cache = new Map<string, Contorno[]>();

/** Como `contornosImagen`, pero recordando los resultados recientes (el texto es la clave). */
export function contornosImagenCodificada(codigo: string, nivel: number, invertir: boolean): Contorno[] | null {
  const clave = `${nivel}|${invertir ? 1 : 0}|${codigo}`;
  const guardado = cache.get(clave);
  if (guardado) return guardado;
  const r = decodificarImagen(codigo);
  if (!r) return null;
  const c = contornosImagen(r, nivel, invertir);
  if (cache.size >= 6) cache.delete(cache.keys().next().value!);
  cache.set(clave, c);
  return c;
}
