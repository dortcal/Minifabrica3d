// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Trofeos: medidas, sin soportes, estables, texto legible por los dos lados y corte de color plano. */
import { strFromU8, unzipSync } from 'fflate';
import { beforeAll, describe, expect, it } from 'vitest';
import type { ManifoldToplevel } from 'manifold-3d';
import { a3MFDosColores } from '../src/exportar/tresmf';
import { PEANAS, REMATES, REMATES_CON_CARA, type Remate } from '../src/motor/formas';
import { fuenteCargada, FUENTES, type FuenteId } from '../src/motor/fuentes';
import type { Kit } from '../src/motor/kit';
import { conArena } from '../src/motor/memoria';
import { procesar } from '../src/motor/procesar';
import type { Malla } from '../src/motor/tipos';
import { fondoPeana } from '../src/motor/trofeos';
import { altoPeana, trofeo, type ParamsTrofeo } from '../src/plantillas/trofeo';
import { aplicarCambio, normalizarParametros } from '../src/plantillas/tipos';
import { contarRoces } from '../src/motor/roces';
import { entorno, zonasSinApoyo } from './entorno';

let wasm: ManifoldToplevel;
let kit: Kit;
beforeAll(async () => { ({ wasm, kit } = await entorno()); });
type R = ReturnType<typeof procesar>;
const bloqueos = (r: R) => r.informe.avisos.filter((a) => a.gravedad === 'bloqueo');
const construir = (p: Partial<ParamsTrofeo>) => trofeo.build(normalizarParametros(trofeo, p), { kit, fuente: fuenteCargada }).solido;

/** Centro de masas de una malla cerrada (suma de tetraedros con el origen). */
function centroDeMasas({ posiciones: v, indices: t }: Malla) {
  let V = 0; const c = [0, 0, 0];
  for (let i = 0; i < t.length; i += 3) {
    const [a, b, d] = [t[i] * 3, t[i + 1] * 3, t[i + 2] * 3];
    const w = v[a] * (v[b + 1] * v[d + 2] - v[b + 2] * v[d + 1]) - v[a + 1] * (v[b] * v[d + 2] - v[b + 2] * v[d]) + v[a + 2] * (v[b] * v[d + 1] - v[b + 1] * v[d]);
    V += w;
    for (let k = 0; k < 3; k++) c[k] += (w * (v[a + k] + v[b + k] + v[d + k])) / 4;
  }
  return c.map((x) => x / V);
}

describe('trofeo', () => {
  it('el de partida mide lo pedido y solo avisa de que tardará', () => {
    const r = procesar(wasm, trofeo, {});
    expect(r.informe.avisos.map((a) => a.codigo)).toEqual(['A9_GRANDE']);
    expect(r.informe.dimensiones.z).toBeCloseTo(100, 1);
    expect(r.informe.agujeros).toBe(2); // las dos asas
  });

  it.each(REMATES)('%s: una pieza, altura exacta y estable con todas las peanas y tamaños', (remate) => {
    PEANAS.forEach((peana, i) => {
      // El tamaño pequeño, el más justo, con todas las peanas; los otros dos, repartidos entre ellas.
      for (const altura of [70, i % 2 ? 100 : 150]) {
        const minimo = Math.ceil(altura * 0.5);
        const r = procesar(wasm, trofeo, { remate, peana, altura, ancho: minimo, reves: 'CEIP' });
        const id = `${remate}/${peana}/${altura}`;
        expect(bloqueos(r), id).toEqual([]);
        expect(r.informe.piezas, id).toBe(1);
        expect(r.informe.dimensiones.z, id).toBeCloseTo(altura, 1);
        // Con la peana más estrecha, hay que inclinarlo más de 20° para que se vuelque.
        const [, y, z] = centroDeMasas(r.malla);
        const medioFondo = (fondoPeana(peana) * minimo) / 2;
        expect((Math.atan((medioFondo - Math.abs(y)) / z) * 180) / Math.PI, id).toBeGreaterThan(20);
        expect(contarRoces(r.malla), id).toBe(0);
      }
    });
  });

  it.each(PEANAS)('peana %s: el texto de partida cabe a su tamaño y se apoya capa a capa', (peana) => {
    const r = procesar(wasm, trofeo, { peana });
    expect(r.informe.avisos.map((a) => a.codigo)).toEqual(['A9_GRANDE']);
    conArena(() => {
      expect(zonasSinApoyo(construir({ peana, remate: 'medallon', textoCentro: '', reves: 'CEIP' }), 1.3)).toEqual([]);
    });
  });

  it('el paso «Dibujo» solo sale en los remates con sitio, y ahí la decoración se nota', () => {
    const campo = trofeo.campos.find((c) => c.clave === 'centro')!;
    for (const remate of REMATES) {
      const p = normalizarParametros(trofeo, { remate });
      const hayCara = REMATES_CON_CARA.includes(remate);
      expect(campo.visible!(p), remate).toBe(hayCara);
      const cambia = Math.abs(procesar(wasm, trofeo, { remate }).informe.volumenMm3 - procesar(wasm, trofeo, { remate, textoCentro: '' }).informe.volumenMm3);
      if (hayCara) expect(cambia, remate).toBeGreaterThan(10); else expect(cambia, remate).toBe(0);
    }
  });

  it.each(['copaAlta', 'ensaladera', 'corona'] as const)('%s: hueca por dentro, también con relieve delante', (remate) => {
    conArena(() => {
      const s = construir({ remate });
      const centro = kit.extruir(kit.circulo(5), 30, 70);
      expect(s.intersect(centro).isEmpty()).toBe(true);
    });
  });

  it.each(REMATES.map((r): [Remate, number] => [r, r === 'estrella' ? 2.7 : 1.3]))(
    '%s: no necesita soportes (cada capa se apoya en la anterior)', (remate, vuelo) => {
      for (const altura of [70, 100, 150]) {
        conArena(() => {
          const s = construir({ remate, altura, reves: 'CEIP' });
          const capa = 0.5;
          for (let z = 0.25; z + capa < altura; z += capa) {
            // Se admite un vuelo de 50° y, además, lo que sobresale un relieve (o el cierre de las patas).
            const apoyo = s.slice(z).offset(capa * Math.tan((50 * Math.PI) / 180) + vuelo, 'Round', 2, 16);
            const aire = s.slice(z + capa).subtract(apoyo);
            expect(aire.isEmpty() ? 0 : aire.area(), `${remate} ${altura} z=${z}`).toBeLessThan(0.05);
          }
        });
      }
    });

  it('la copa está hueca y abierta por arriba, con pared de sobra', () => {
    conArena(() => {
      const s = construir({ textoCentro: '' });
      const corte = s.slice(90).decompose().sort((a, b) => b.area() - a.area())[0];
      const contornos = corte.toPolygons().length;
      expect(contornos).toBeGreaterThanOrEqual(2); // pared con hueco dentro
      expect(corte.offset(-1.1, 'Round').isEmpty()).toBe(false); // más de 2,2 mm
      expect(s.slice(99.9).toPolygons()).toHaveLength(2); // abierta
    });
  });

  it('las letras se leen del derecho por delante y por detrás (la «L» lleva su palo a la izquierda)', () => {
    conArena(() => {
      const base = { texto: '', fuente: 'clara', textoCentro: '', peana: 'cuadrada' } as const;
      const liso = construir(base);
      const lado = (x: number) => kit.M.cube([100, 200, 200]).translate([x < 0 ? -100 : 0, -100, 0]);
      const relieve = construir({ ...base, texto: 'L', alturaLetra: 11 }).subtract(liso);
      expect(relieve.boundingBox().max[1]).toBeLessThan(0); // está delante
      expect(relieve.intersect(lado(-1)).volume()).toBeGreaterThan(relieve.volume() * 0.55);
      const grabado = liso.subtract(construir({ ...base, reves: 'L' }));
      expect(grabado.boundingBox().min[1]).toBeGreaterThan(0); // está detrás
      expect(grabado.intersect(lado(1)).volume()).toBeGreaterThan(grabado.volume() * 0.55); // visto desde atrás, x va al revés
    });
  });

  it.each(REMATES)('%s a dos colores: un solo cambio de filamento, justo encima de la peana', (remate) => {
    const r = procesar(wasm, trofeo, { remate, reves: 'CEIP' }, undefined, { dosColores: true });
    expect(r.informe.dosColores?.alturaCambio).toBeCloseTo(altoPeana(100), 2);
    const xml = strFromU8(unzipSync(a3MFDosColores(r.partes!, { partes: trofeo.partesColor }))['3D/3dmodel.model']);
    expect(xml).toContain('Peana · filamento 1');
    expect(xml).toContain('Trofeo · filamento 2');
  });

  it('al cambiar la altura crece entero, y vuelve a su sitio', () => {
    const grande = aplicarCambio(trofeo, trofeo.valoresIniciales, 'altura', 150);
    expect(grande.ancho).toBe(87);
    expect(aplicarCambio(trofeo, grande, 'altura', 100)).toEqual(trofeo.valoresIniciales);
  });

  it.each(Object.keys(FUENTES) as FuenteId[])('letra %s: una palabra corta y grande sale sin avisos de letra fina', (fuente) => {
    const p = aplicarCambio(trofeo, { ...trofeo.valoresIniciales, texto: 'Gol', alturaLetra: 9, textoCentro: '1' }, 'fuente', fuente);
    const r = procesar(wasm, trofeo, p);
    expect(bloqueos(r)).toEqual([]);
    expect(r.informe.avisos.map((a) => a.codigo)).not.toContain('A1_FINO');
  });

  it('regenera en menos de 900 ms (Node)', () => {
    procesar(wasm, trofeo, {});
    expect(procesar(wasm, trofeo, { texto: 'VELOCIDAD' }).milisegundos).toBeLessThan(900);
  });
});
