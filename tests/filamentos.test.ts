// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Paleta de 15 filamentos: nombres, colores distinguibles y compatibilidad con diseños antiguos. */
import { describe, expect, it } from 'vitest';
import { strFromU8, unzipSync } from 'fflate';
import { COLOR_POR_DEFECTO, FILAMENTOS, nombreFilamento } from '../src/app/editor/filamentos';
import { a3MF, a3MFDosColores } from '../src/exportar/tresmf';
import { leerProyecto } from '../src/exportar/proyecto';
import type { Malla } from '../src/motor/tipos';

/** Colores de la paleta de 8 anterior: los diseños guardados los usan, no pueden cambiar. */
const ANTERIORES = {
  Naranja: '#ff6b2c', Turquesa: '#12b5a6', Amarillo: '#ffc531', Rosa: '#f2559a',
  Azul: '#3d7bf7', Verde: '#43b049', Blanco: '#f3f2ee', Negro: '#2e3038',
};

/** sRGB → CIELAB (D65). */
function lab(hex: string): [number, number, number] {
  const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  const [r, g, b] = [1, 3, 5].map((i) => lin(parseInt(hex.slice(i, i + 2), 16) / 255));
  const x = (0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047;
  const y = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const z = (0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883;
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}

/** Diferencia de color CIEDE2000 (Sharma, Wu y Dalal, 2005). */
function deltaE2000(p: string, q: string): number {
  const [L1, a1, b1] = lab(p), [L2, a2, b2] = lab(q);
  const rad = Math.PI / 180;
  const Cm = (Math.hypot(a1, b1) + Math.hypot(a2, b2)) / 2;
  const G = 0.5 * (1 - Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)));
  const a1p = (1 + G) * a1, a2p = (1 + G) * a2;
  const C1 = Math.hypot(a1p, b1), C2 = Math.hypot(a2p, b2);
  const h = (b: number, a: number) => ((Math.atan2(b, a) / rad) + 360) % 360;
  const h1 = h(b1, a1p), h2 = h(b2, a2p);
  let dh = h2 - h1;
  if (C1 * C2 === 0) dh = 0; else if (dh > 180) dh -= 360; else if (dh < -180) dh += 360;
  const dL = L2 - L1, dC = C2 - C1, dH = 2 * Math.sqrt(C1 * C2) * Math.sin((dh / 2) * rad);
  const Lm = (L1 + L2) / 2, Cmp = (C1 + C2) / 2;
  const hm = C1 * C2 === 0 ? h1 + h2 : Math.abs(h1 - h2) <= 180 ? (h1 + h2) / 2 : (h1 + h2 + (h1 + h2 < 360 ? 360 : -360)) / 2;
  const T = 1 - 0.17 * Math.cos((hm - 30) * rad) + 0.24 * Math.cos(2 * hm * rad) + 0.32 * Math.cos((3 * hm + 6) * rad) - 0.2 * Math.cos((4 * hm - 63) * rad);
  const Sl = 1 + (0.015 * (Lm - 50) ** 2) / Math.sqrt(20 + (Lm - 50) ** 2), Sc = 1 + 0.045 * Cmp, Sh = 1 + 0.015 * Cmp * T;
  const Rt = -2 * Math.sqrt(Cmp ** 7 / (Cmp ** 7 + 25 ** 7)) * Math.sin(60 * Math.exp(-(((hm - 275) / 25) ** 2)) * rad);
  return Math.sqrt((dL / Sl) ** 2 + (dC / Sc) ** 2 + (dH / Sh) ** 2 + Rt * (dC / Sc) * (dH / Sh));
}

/** Un triángulo basta para comprobar el color del 3MF. */
const malla: Malla = { posiciones: new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), indices: new Uint32Array([0, 1, 2]) };

describe('paleta de filamentos', () => {
  it('tiene exactamente 15 colores, con nombres y colores sin repetir', () => {
    expect(FILAMENTOS).toHaveLength(15);
    expect(new Set(FILAMENTOS.map((f) => f.nombre)).size).toBe(15);
    expect(new Set(FILAMENTOS.map((f) => f.hex)).size).toBe(15);
    for (const f of FILAMENTOS) expect(f.hex).toMatch(/^#[0-9a-f]{6}$/);
  });

  it('incluye los colores pedidos: violeta, morado, rojo, marrón y gris', () => {
    const nombres = FILAMENTOS.map((f) => f.nombre);
    for (const n of ['Violeta', 'Morado', 'Rojo', 'Marrón', 'Gris']) expect(nombres).toContain(n);
  });

  it('conserva el valor exacto de los 8 colores anteriores', () => {
    for (const [nombre, hex] of Object.entries(ANTERIORES)) expect(nombreFilamento(hex)).toBe(nombre);
    expect(nombreFilamento(COLOR_POR_DEFECTO)).toBe('Naranja');
  });

  it('todos los colores se distinguen bien entre sí (ΔE2000 ≥ 18), también violeta y morado', () => {
    let minimo = Infinity, par = '';
    for (let i = 0; i < FILAMENTOS.length; i++) {
      for (let j = i + 1; j < FILAMENTOS.length; j++) {
        const d = deltaE2000(FILAMENTOS[i].hex, FILAMENTOS[j].hex);
        if (d < minimo) { minimo = d; par = `${FILAMENTOS[i].nombre}-${FILAMENTOS[j].nombre}`; }
      }
    }
    expect(minimo, `par más parecido: ${par}`).toBeGreaterThanOrEqual(18);
    expect(deltaE2000(nombreHex('Violeta'), nombreHex('Morado'))).toBeGreaterThan(18);
  });

  it('reconoce el color sin importar mayúsculas y no inventa nombres para colores fuera de la paleta', () => {
    expect(nombreFilamento('#7B2D8E')).toBe('Morado');
    expect(nombreFilamento('#123456')).toBeUndefined();
    expect(nombreFilamento(null)).toBeUndefined();
  });

  it('el 3MF lleva los colores nuevos, a uno y a dos colores', () => {
    const uno = strFromU8(unzipSync(a3MF(malla, { color: nombreHex('Marrón') }))['3D/3dmodel.model']);
    expect(uno).toContain('displaycolor="#8B5A36FF"');
    const dos = strFromU8(unzipSync(a3MFDosColores({ base: malla, detalle: malla }, { color: nombreHex('Gris'), color2: nombreHex('Violeta') }))['3D/3dmodel.model']);
    expect(dos).toContain('displaycolor="#9B9EA6FF"');
    expect(dos).toContain('displaycolor="#A86EE6FF"');
  });

  it('un diseño guardado con un color de la paleta anterior se sigue abriendo con su color', () => {
    const p = leerProyecto(JSON.stringify({ formato: 'pequefabrica3d-proyecto', version: 1, plantilla: 'llavero', nombre: 'Lola', parametros: {}, color: '#12B5A6', color2: '#2e3038' }));
    expect(p.color).toBe('#12b5a6');
    expect(nombreFilamento(p.color)).toBe('Turquesa');
    expect(nombreFilamento(p.color2)).toBe('Negro');
  });
});

function nombreHex(nombre: string): string {
  return FILAMENTOS.find((f) => f.nombre === nombre)!.hex;
}
