// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Diseños a dos colores: separación base/decoración, 3MF multicolor y guardado del segundo color. */
import { beforeAll, describe, expect, it } from 'vitest';
import { strFromU8, unzipSync } from 'fflate';
import type { ManifoldToplevel } from 'manifold-3d';
import { procesar } from '../src/motor/procesar';
import { contadores } from '../src/motor/memoria';
import type { Malla } from '../src/motor/tipos';
import { llavero } from '../src/plantillas/llavero';
import { iman } from '../src/plantillas/iman';
import { placa } from '../src/plantillas/placa';
import type { Plantilla } from '../src/plantillas/tipos';
import { a3MFDosColores } from '../src/exportar/tresmf';
import { crearProyecto, leerProyecto, proyectoAJSON } from '../src/exportar/proyecto';
import { almacenEnMemoria, Disenos } from '../src/almacen/disenos';
import { entorno } from './entorno';

let wasm: ManifoldToplevel;
beforeAll(async () => { ({ wasm } = await entorno()); });

const DOS = { dosColores: true };

/** Volumen de una malla cerrada (teorema de la divergencia). */
function volumen(m: Malla): number {
  const v = m.posiciones, t = m.indices;
  let s = 0;
  for (let i = 0; i < t.length; i += 3) {
    const a = t[i] * 3, b = t[i + 1] * 3, c = t[i + 2] * 3;
    s += v[a] * (v[b + 1] * v[c + 2] - v[b + 2] * v[c + 1])
      - v[a + 1] * (v[b] * v[c + 2] - v[b + 2] * v[c])
      + v[a + 2] * (v[b] * v[c + 1] - v[b + 1] * v[c]);
  }
  return s / 6;
}

const zMin = (m: Malla) => { let z = Infinity; for (let i = 2; i < m.posiciones.length; i += 3) z = Math.min(z, m.posiciones[i]); return z; };
const zMax = (m: Malla) => { let z = -Infinity; for (let i = 2; i < m.posiciones.length; i += 3) z = Math.max(z, m.posiciones[i]); return z; };

describe('separación en dos colores', () => {
  it('letras que sobresalen: base + letras = pieza entera, y se puede cambiar el filamento por altura', () => {
    const r = procesar(wasm, llavero, { texto: 'DOZC', grosor: 3 }, undefined, DOS);
    expect(r.informe.imprimible).toBe(true);
    expect(r.partes).toBeDefined();
    const { base, detalle } = r.partes!;
    expect(volumen(base) + volumen(detalle)).toBeCloseTo(volumen(r.malla), 1);
    expect(r.informe.dosColores!.volumenDetalleMm3).toBeCloseTo(volumen(detalle), 1);
    expect(zMax(base)).toBeCloseTo(3, 4);
    expect(zMin(detalle)).toBeCloseTo(3, 4);
    expect(r.informe.dosColores!.alturaCambio).toBe(3);
  });

  it('a un color la pieza no cambia y no hay partes', () => {
    const uno = procesar(wasm, llavero, { texto: 'DOZC' });
    const dos = procesar(wasm, llavero, { texto: 'DOZC' }, undefined, DOS);
    expect(uno.partes).toBeUndefined();
    expect(uno.informe.dosColores).toBeUndefined();
    expect(volumen(uno.malla)).toBeCloseTo(volumen(dos.malla), 3);
  });

  it('letras hundidas a dos colores: se rellenan a ras (incrustadas) y no hay cambio por altura', () => {
    const p = { texto: 'BOA8', acabado: 'grabado', alturaRelieve: 1, grosor: 3 } as const;
    const hueco = procesar(wasm, llavero, p);
    const r = procesar(wasm, llavero, p, undefined, DOS);
    const { base, detalle } = r.partes!;
    // La base es la pieza de un color (con el hueco) y la decoración rellena exactamente el hueco.
    expect(volumen(base)).toBeCloseTo(volumen(hueco.malla), 1);
    expect(volumen(base) + volumen(detalle)).toBeCloseTo(volumen(r.malla), 1);
    expect(zMax(detalle)).toBeCloseTo(3, 4);
    expect(zMin(detalle)).toBeCloseTo(2, 4);
    expect(r.informe.dimensiones.z).toBeCloseTo(3, 4);
    expect(r.informe.dosColores!.alturaCambio).toBeNull();
  });

  it('sin texto ni dibujo no hay segundo color y se explica', () => {
    const r = procesar(wasm, llavero, { texto: '', icono: 'ninguno' }, undefined, DOS);
    expect(r.partes).toBeUndefined();
    expect(r.informe.avisos.map((a) => a.codigo)).toContain('C1_SIN_DECORACION');
    expect(r.informe.imprimible).toBe(true);
  });

  it.each([
    ['imán', iman, {}],
    ['imán con letras hundidas', iman, { acabado: 'grabado' }],
    ['placa con marco y agujeros', placa, { fijacion: 'agujeros' }],
    ['llavero con dibujo', llavero, { icono: 'balon', posicionIcono: 'arriba', alto: 34 }],
    ['llavero con dibujo colocado a mano', llavero, { icono: 'estrella', posicionIcono: 'libre', iconoX: 18, iconoY: 4, tamanoIcono: 8 }],
    ['imán con dibujo colocado a mano y letras hundidas', iman, { icono: 'flor', posicionIcono: 'libre', acabado: 'grabado', tamanoIcono: 12 }],
  ])('%s: dos partes sin solaparse y una sola pieza', (_n, pl, p) => {
    const r = procesar(wasm, pl as unknown as Plantilla<Record<string, unknown>>, p as Record<string, unknown>, undefined, DOS);
    expect(r.informe.imprimible).toBe(true);
    expect(r.informe.piezas).toBe(1);
    const { base, detalle } = r.partes!;
    expect(volumen(base)).toBeGreaterThan(0);
    expect(volumen(detalle)).toBeGreaterThan(0);
    expect(volumen(base) + volumen(detalle)).toBeCloseTo(volumen(r.malla), 0);
  });

  it('no deja memoria WASM sin liberar', () => {
    const antes = { ...contadores };
    for (const texto of ['A', 'AB', 'ABC']) procesar(wasm, llavero, { texto, acabado: 'grabado' }, undefined, DOS);
    expect(contadores.registrados - antes.registrados).toBe(contadores.liberados - antes.liberados);
  });
});

describe('3MF a dos colores', () => {
  it('un objeto con dos partes, colores y filamentos 1 y 2', () => {
    const r = procesar(wasm, llavero, { texto: 'DOZC' }, undefined, DOS);
    const archivos = unzipSync(a3MFDosColores(r.partes!, { nombre: 'Camiseta <DOZC>', color: '#ffd500', color2: '#111111' }));
    expect(Object.keys(archivos).sort()).toEqual(['3D/3dmodel.model', 'Metadata/model_settings.config', '[Content_Types].xml', '_rels/.rels']);
    const xml = strFromU8(archivos['3D/3dmodel.model']);
    expect(xml).toContain('unit="millimeter"');
    expect(xml).toContain('displaycolor="#FFD500FF"');
    expect(xml).toContain('displaycolor="#111111FF"');
    expect(xml).toContain('<components><component objectid="2"/><component objectid="3"/></components>');
    expect(xml).toContain('<build><item objectid="4"/></build>');
    expect(xml).toContain('Camiseta &lt;DOZC&gt;');
    const vertices = (r.partes!.base.posiciones.length + r.partes!.detalle.posiciones.length) / 3;
    expect(xml.match(/<vertex /g)!.length).toBe(vertices);
    const ajustes = strFromU8(archivos['Metadata/model_settings.config']);
    expect(ajustes).toMatch(/<part id="2"[^>]*>\s*<metadata key="name" value="Base · filamento 1"\/>\s*<metadata key="extruder" value="1"\/>/);
    expect(ajustes).toMatch(/<part id="3"[^>]*>\s*<metadata key="name" value="Letras y dibujos · filamento 2"\/>\s*<metadata key="extruder" value="2"\/>/);
    expect(strFromU8(archivos['[Content_Types].xml'])).toContain('Extension="config"');
  });
});

describe('guardar el segundo color', () => {
  it('el archivo de proyecto y «Mis diseños» conservan los dos colores', async () => {
    const p = leerProyecto(proyectoAJSON(crearProyecto('llavero', 'Camiseta', { texto: 'DOZC' }, { color: '#FFC531', color2: '#2E3038' })));
    expect(p.color).toBe('#ffc531');
    expect(p.color2).toBe('#2e3038');
    expect(leerProyecto(JSON.stringify({ ...p, color2: 'rojo' })).color2).toBeUndefined();
    const d = new Disenos(almacenEnMemoria());
    const g = await d.guardar({ id: 'x', plantilla: 'llavero', nombre: 'Camiseta', parametros: { texto: 'DOZC' }, color: '#ffc531', color2: '#2e3038' });
    expect((await d.obtener(g.id))?.color2).toBe('#2e3038');
    expect(Disenos.aProyecto(g).color2).toBe('#2e3038');
  });
});
