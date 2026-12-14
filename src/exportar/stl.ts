// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Exportador STL binario. Formato: cabecera de 80 bytes, nº de triángulos (uint32 LE) y por
 * triángulo: normal (3 × float32), 3 vértices (9 × float32) y 2 bytes de atributos.
 * STL no guarda unidades: escribimos milímetros, que es lo que suponen todos los laminadores.
 */
import type { Malla } from '../motor/tipos';
import { APLICACION_ASCII } from '../creditos';

export function aSTLBinario(malla: Malla, nombre = 'Mi diseno'): Uint8Array {
  const { posiciones: v, indices: t } = malla;
  const nt = t.length / 3;
  const buf = new ArrayBuffer(84 + 50 * nt);
  const dv = new DataView(buf);
  const cabecera = `${nombre} - ${APLICACION_ASCII} - unidades: mm`.normalize('NFD').replace(/[^\x20-\x7e]/g, '').slice(0, 80);
  for (let i = 0; i < cabecera.length; i++) dv.setUint8(i, cabecera.charCodeAt(i));
  dv.setUint32(80, nt, true);
  let o = 84;
  for (let i = 0; i < nt; i++) {
    const a = t[3 * i] * 3, b = t[3 * i + 1] * 3, c = t[3 * i + 2] * 3;
    const ux = v[b] - v[a], uy = v[b + 1] - v[a + 1], uz = v[b + 2] - v[a + 2];
    const wx = v[c] - v[a], wy = v[c + 1] - v[a + 1], wz = v[c + 2] - v[a + 2];
    let nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx;
    const l = Math.hypot(nx, ny, nz) || 1;
    nx /= l; ny /= l; nz /= l;
    dv.setFloat32(o, nx, true); dv.setFloat32(o + 4, ny, true); dv.setFloat32(o + 8, nz, true);
    o += 12;
    for (const idx of [a, b, c]) {
      dv.setFloat32(o, v[idx], true); dv.setFloat32(o + 4, v[idx + 1], true); dv.setFloat32(o + 8, v[idx + 2], true);
      o += 12;
    }
    dv.setUint16(o, 0, true);
    o += 2;
  }
  return new Uint8Array(buf);
}
