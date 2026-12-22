// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Infla una silueta como un globo. Lógica pura, sin WASM.
 *
 * Se resuelve la ecuación de Poisson (∇²u = −1, con u = 0 en el borde), que es la forma que toma una
 * membrana al soplar, y la altura es √u: en un círculo sale media esfera achatada y en un brazo largo, un
 * cilindro. Las partes anchas suben más que las finas y no quedan crestas, como pasaría con la simple
 * distancia al borde. La malla es cerrada por construcción: tapa curva, fondo plano y pared.
 */

/** Rejilla de la malla: con unos 130 puntos por lado las curvas se ven suaves y el archivo no pesa. */
export const PUNTOS_MALLA = 130;
/** La raíz sube en vertical justo en el borde y la malla saldría dentada: esto le da una pendiente finita. */
const BORDE_SUAVE = 0.15;
const U = 127.5;

export interface Inflado {
  ancho: number;
  alto: number;
  /** Cobertura 0–255 en cada nodo; la fila 0 es la de ABAJO y el contorno exterior siempre es 0. */
  campo: Float32Array;
  /** Altura de 0 a 1 en cada nodo (0 fuera). */
  altura: Float32Array;
  /** Píxeles de la silueta original por paso de la malla. */
  paso: number;
}

/** Prepara la rejilla de la malla y calcula las alturas. */
export function inflar(cobertura: Uint8Array, ancho: number, alto: number): Inflado {
  const paso = Math.max(1, Math.max(ancho, alto) / PUNTOS_MALLA);
  const W = Math.ceil((ancho - 1) / paso) + 5, H = Math.ceil((alto - 1) / paso) + 5;
  const leer = (x: number, y: number) => (x < 0 || y < 0 || x >= ancho || y >= alto ? 0 : cobertura[y * ancho + x]);
  const campo = new Float32Array(W * H);
  for (let j = 1; j < H - 1; j++) {
    for (let i = 1; i < W - 1; i++) {
      // El nodo (2, 2) es el píxel de abajo a la izquierda.
      const x = (i - 2) * paso, y = alto - 1 - (j - 2) * paso;
      const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0;
      let v = (leer(x0, y0) * (1 - fx) + leer(x0 + 1, y0) * fx) * (1 - fy) + (leer(x0, y0 + 1) * (1 - fx) + leer(x0 + 1, y0 + 1) * fx) * fy;
      if (Math.abs(v - U) < 0.5) v = U + 0.5; // nunca justo en el borde
      campo[j * W + i] = v;
    }
  }

  // Sobrerrelajación con las distancias reales al borde (Shortley–Weller): así la altura sigue el
  // contorno suave y no los escalones de la rejilla.
  const dentro: number[] = [];
  for (let k = 0; k < campo.length; k++) if (campo[k] >= U) dentro.push(k);
  const coef = new Float32Array(dentro.length * 5);
  dentro.forEach((k, q) => {
    const d = [1, -1, W, -W].map((s) => (campo[k + s] >= U ? 1 : cruce(campo[k], campo[k + s])));
    const [e, o, n, s] = d;
    const c = [2 / (e * (e + o)), 2 / (o * (e + o)), 2 / (n * (n + s)), 2 / (s * (n + s))];
    const suma = c[0] + c[1] + c[2] + c[3];
    c.forEach((v, m) => { coef[q * 5 + m] = d[m] === 1 && campo[k + [1, -1, W, -W][m]] >= U ? v / suma : 0; });
    coef[q * 5 + 4] = 1 / suma;
  });
  const u = new Float32Array(W * H);
  const omega = 1.93;
  for (let v = 0; v < 260; v++) {
    let cambio = 0, mayor = 0;
    for (let q = 0; q < dentro.length; q++) {
      const k = dentro[q], b = q * 5;
      const nuevo = coef[b] * u[k + 1] + coef[b + 1] * u[k - 1] + coef[b + 2] * u[k + W] + coef[b + 3] * u[k - W] + coef[b + 4];
      const dif = omega * (nuevo - u[k]);
      u[k] += dif;
      cambio = Math.max(cambio, Math.abs(dif));
      mayor = Math.max(mayor, u[k]);
    }
    if (cambio < mayor * 1e-4) break;
  }
  let maximo = 1e-9;
  for (const k of dentro) maximo = Math.max(maximo, u[k]);
  const altura = u.map((x) => (Math.sqrt(Math.max(0, x) / maximo + BORDE_SUAVE ** 2) - BORDE_SUAVE) / (Math.sqrt(1 + BORDE_SUAVE ** 2) - BORDE_SUAVE));
  return { ancho: W, alto: H, campo, altura, paso };
}

/** Fracción del paso a la que el campo cruza el borde (sin acercarse tanto que salgan triángulos sin área). */
const cruce = (a: number, b: number) => Math.min(0.92, Math.max(0.08, (a - U) / (a - b)));

export interface MallaCerrada { vertices: Float32Array; triangulos: Uint32Array }

/**
 * Malla cerrada del inflado, con el fondo en z = 0. `escala` son los mm por píxel de la silueta original;
 * el origen de x, y es el píxel de abajo a la izquierda. La altura es `borde` en el contorno y llega
 * a `borde + volumen` en lo más alto.
 */
export function mallaInflada(f: Inflado, escala: number, borde: number, volumen: number): MallaCerrada {
  const { ancho: W, alto: H, campo, altura } = f;
  const s = f.paso * escala;
  const arriba: number[] = []; // x, y, z de la tapa; el fondo repite x, y con z = 0
  const indice = new Map<number, number>();
  const nodo = (k: number): number => {
    let id = indice.get(k * 3);
    if (id === undefined) {
      id = arriba.length / 3;
      indice.set(k * 3, id);
      arriba.push(((k % W) - 2) * s, (Math.floor(k / W) - 2) * s, borde + volumen * altura[k]);
    }
    return id;
  };
  /** Vértice donde el contorno cruza la arista entre dos nodos (eje 1 = horizontal, 2 = vertical). */
  const corte = (a: number, b: number): number => {
    const k = Math.min(a, b), eje = Math.abs(a - b) === 1 ? 1 : 2;
    const clave = k * 3 + eje;
    let id = indice.get(clave);
    if (id === undefined) {
      const [d, e] = campo[a] >= U ? [a, b] : [b, a];
      const t = cruce(campo[d], campo[e]);
      const x = (d % W) + t * ((e % W) - (d % W)), y = Math.floor(d / W) + t * (Math.floor(e / W) - Math.floor(d / W));
      id = arriba.length / 3;
      indice.set(clave, id);
      arriba.push((x - 2) * s, (y - 2) * s, borde);
    }
    return id;
  };

  const tapa: number[] = [];
  const contorno: [number, number][] = [];
  const poligono = (p: { id: number; corte: boolean }[]) => {
    for (let i = 1; i < p.length - 1; i++) tapa.push(p[0].id, p[i].id, p[i + 1].id);
    p.forEach((v, i) => { const w = p[(i + 1) % p.length]; if (v.corte && w.corte) contorno.push([v.id, w.id]); });
  };
  for (let j = 0; j < H - 1; j++) {
    for (let i = 0; i < W - 1; i++) {
      const esq = [j * W + i, j * W + i + 1, (j + 1) * W + i + 1, (j + 1) * W + i];
      const d = esq.map((k) => campo[k] >= U);
      const cuantas = d.filter(Boolean).length;
      if (cuantas === 0) continue;
      if (cuantas === 4) {
        const [a, b, c, e] = esq.map(nodo);
        // La diagonal une los nodos de altura más parecida: la curva queda más lisa.
        if (Math.abs(altura[esq[0]] - altura[esq[2]]) <= Math.abs(altura[esq[1]] - altura[esq[3]])) tapa.push(a, b, c, a, c, e);
        else tapa.push(a, b, e, b, c, e);
        continue;
      }
      const separadas = cuantas === 2 && d[0] === d[2] && esq.reduce((t, k) => t + campo[k], 0) / 4 < U;
      if (separadas) {
        d.forEach((v, k) => {
          if (!v) return;
          const ant = esq[(k + 3) % 4], sig = esq[(k + 1) % 4];
          poligono([{ id: corte(ant, esq[k]), corte: true }, { id: nodo(esq[k]), corte: false }, { id: corte(esq[k], sig), corte: true }]);
        });
        continue;
      }
      const p: { id: number; corte: boolean }[] = [];
      for (let k = 0; k < 4; k++) {
        const sig = (k + 1) % 4;
        if (d[k]) p.push({ id: nodo(esq[k]), corte: false });
        if (d[k] !== d[sig]) p.push({ id: corte(esq[k], esq[sig]), corte: true });
      }
      poligono(p);
    }
  }

  const n = arriba.length / 3;
  const vertices = new Float32Array(n * 6);
  vertices.set(arriba);
  for (let k = 0; k < n; k++) vertices.set([arriba[k * 3], arriba[k * 3 + 1], 0], (n + k) * 3);
  const t: number[] = [];
  for (let k = 0; k < tapa.length; k += 3) t.push(tapa[k], tapa[k + 1], tapa[k + 2], n + tapa[k], n + tapa[k + 2], n + tapa[k + 1]);
  // La pared recorre el contorno al revés que la tapa para que todas las caras miren hacia fuera.
  for (const [a, b] of contorno) t.push(b, a, n + a, b, n + a, n + b);
  return { vertices, triangulos: Uint32Array.from(t) };
}
