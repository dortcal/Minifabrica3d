import { beforeAll, describe, expect, it } from 'vitest';
import { unzipSync, strFromU8 } from 'fflate';
import type { ManifoldToplevel } from 'manifold-3d';
import { procesar } from '../src/motor/procesar';
import { llavero } from '../src/plantillas/llavero';
import { aSTLBinario } from '../src/exportar/stl';
import { aOBJ } from '../src/exportar/obj';
import { a3MF } from '../src/exportar/tresmf';
import { crearProyecto, ErrorProyecto, leerProyecto, proyectoAJSON } from '../src/exportar/proyecto';
import { entorno } from './entorno';

let wasm: ManifoldToplevel;
beforeAll(async () => { ({ wasm } = await entorno()); });

describe('STL binario', () => {
  it('tiene el tamaño exacto, la cabecera y las coordenadas en mm de la malla', () => {
    const { malla, informe } = procesar(wasm, llavero, { texto: 'Ñandú' });
    const stl = aSTLBinario(malla, 'Ñandú');
    const n = malla.indices.length / 3;
    expect(stl.byteLength).toBe(84 + 50 * n);
    const dv = new DataView(stl.buffer);
    expect(dv.getUint32(80, true)).toBe(n);
    expect(new TextDecoder().decode(stl.slice(0, 80))).toMatch(/^Nandu - PequeFabrica 3D - unidades: mm/);
    let maxZ = -Infinity, minZ = Infinity;
    for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) {
      const z = dv.getFloat32(84 + 50 * i + 12 + 12 * k + 8, true);
      maxZ = Math.max(maxZ, z); minZ = Math.min(minZ, z);
    }
    expect(minZ).toBeCloseTo(0, 5);
    expect(maxZ).toBeCloseTo(informe.dimensiones.z, 2);
  });

  it('las normales apuntan hacia fuera (la cara inferior mira hacia -z)', () => {
    const { malla } = procesar(wasm, llavero, { texto: '' });
    const dv = new DataView(aSTLBinario(malla).buffer);
    let abajo = 0;
    for (let i = 0; i < malla.indices.length / 3; i++) {
      const o = 84 + 50 * i;
      const z = [0, 1, 2].map((k) => dv.getFloat32(o + 12 + 12 * k + 8, true));
      if (z.every((v) => Math.abs(v) < 1e-6)) {
        expect(dv.getFloat32(o + 8, true)).toBeCloseTo(-1, 3);
        abajo++;
      }
    }
    expect(abajo).toBeGreaterThan(0);
  });
});

describe('OBJ', () => {
  const leer = (bytes: Uint8Array) => {
    const lineas = new TextDecoder().decode(bytes).trimEnd().split('\n');
    const filas = (letra: string) => lineas.filter((l) => l.startsWith(`${letra} `)).map((l) => l.split(' ').slice(1).map(Number));
    return { lineas, v: filas('v'), f: filas('f') };
  };

  it('lleva la malla completa en mm, con los índices desde 1 y el mismo orden de giro', () => {
    const { malla } = procesar(wasm, llavero, { texto: 'Ñandú' });
    const { v, f } = leer(aOBJ(malla, 'Ñandú'));
    expect(v.length).toBe(malla.posiciones.length / 3);
    expect(f.flat()).toEqual(Array.from(malla.indices, (i) => i + 1));
    const desvio = v.flat().reduce((m, x, i) => Math.max(m, Math.abs(x - malla.posiciones[i])), 0);
    expect(desvio).toBeLessThan(1e-5);
  });

  it('un nombre con tildes, símbolos o saltos de línea no rompe el archivo', () => {
    const { malla } = procesar(wasm, llavero, { texto: '' });
    const { lineas } = leer(aOBJ(malla, 'Peña y\nv 1 2 3 Zoé'));
    expect(lineas[0]).toBe('# Pena yv 1 2 3 Zoe - PequeFabrica 3D - unidades: mm');
    expect(lineas[1]).toBe('o Pena_yv_1_2_3_Zoe');
    expect(lineas.slice(2).every((l) => /^(v( -?[\d.]+(e-\d+)?){3}|f( \d+){3})$/.test(l))).toBe(true);
    expect(leer(aOBJ(malla, '★')).lineas[1]).toBe('o Mi_diseno');
  });
});

describe('3MF', () => {
  it('es un paquete válido con unidad milímetro y la malla completa', () => {
    const { malla } = procesar(wasm, llavero, {});
    const archivos = unzipSync(a3MF(malla, { nombre: 'Llavero de <Lucía> & "Co"', color: '#22aa88' }));
    expect(Object.keys(archivos).sort()).toEqual(['3D/3dmodel.model', '[Content_Types].xml', '_rels/.rels']);
    const xml = strFromU8(archivos['3D/3dmodel.model']);
    expect(xml).toContain('unit="millimeter"');
    expect(xml).toContain('Llavero de &lt;Lucía&gt; &amp; &quot;Co&quot;');
    expect(xml).toContain('displaycolor="#22AA88FF"');
    expect(xml.match(/<vertex /g)!.length).toBe(malla.posiciones.length / 3);
    expect(xml.match(/<triangle /g)!.length).toBe(malla.indices.length / 3);
  });
});

describe('archivo de proyecto', () => {
  it('ida y vuelta conserva los parámetros', () => {
    const { parametros } = procesar(wasm, llavero, { texto: 'Hugo', forma: 'corazon', grosor: 4 });
    const leido = leerProyecto(proyectoAJSON(crearProyecto('llavero', 'Llavero de Hugo', parametros)));
    expect(leido.parametros).toEqual(parametros);
    expect(leido.plantilla).toBe('llavero');
  });

  it('rechaza archivos ajenos y corrige parámetros manipulados', () => {
    expect(() => leerProyecto('no es json')).toThrow(ErrorProyecto);
    expect(() => leerProyecto('{"formato":"otro"}')).toThrow(ErrorProyecto);
    expect(() => leerProyecto(JSON.stringify({ formato: 'pequefabrica3d-proyecto', version: 99, plantilla: 'llavero' }))).toThrow(/más nueva/);
    const p = leerProyecto(JSON.stringify({ formato: 'minifabrica3d-proyecto', version: 1, plantilla: 'llavero',
      parametros: { grosor: 1000, texto: 'X'.repeat(500), forma: '<script>' } }));
    expect(p.parametros.grosor).toBe(6);
    expect((p.parametros.texto as string).length).toBe(16);
    expect(p.parametros.forma).toBe('rectangulo');
  });
});
