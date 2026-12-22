// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Del dibujo al 3D: lectura del dibujo, inflado, alturas por color, sin soportes, peana y montaje. */
import { beforeAll, describe, expect, it } from 'vitest';
import type { Manifold, ManifoldToplevel } from 'manifold-3d';
import { cabeceraFigura, codificarFigura, decodificarFigura, figuraDePixeles, LADO_MAXIMO_FIGURA, prepararSilueta } from '../src/motor/figura';
import { inflar, mallaInflada } from '../src/motor/inflar';
import { ESTILOS_VOLUMEN, HOLGURA, PESTANA } from '../src/motor/dibujo3d';
import { fuenteCargada } from '../src/motor/fuentes';
import type { Kit } from '../src/motor/kit';
import { conArena } from '../src/motor/memoria';
import { procesar } from '../src/motor/procesar';
import { contarRoces } from '../src/motor/roces';
import type { Pieza, PiezaMontada } from '../src/motor/tipos';
import { dibujo, type ParamsDibujo } from '../src/plantillas/dibujo';
import { EJEMPLOS, type EjemploId } from '../src/plantillas/dibujo/ejemplos';
import { aplicarCambio, normalizarParametros } from '../src/plantillas/tipos';
import { entorno } from './entorno';

let wasm: ManifoldToplevel;
let kit: Kit;
beforeAll(async () => { ({ wasm, kit } = await entorno()); });

type RGBA = [number, number, number, number];
/** Imagen RGBA a partir de una función de color por píxel. */
function pintar(ancho: number, alto: number, f: (x: number, y: number) => RGBA): Uint8Array {
  const d = new Uint8Array(ancho * alto * 4);
  for (let y = 0; y < alto; y++) for (let x = 0; x < ancho; x++) d.set(f(x, y), (y * ancho + x) * 4);
  return d;
}
const NADA: RGBA = [0, 0, 0, 0], AZUL: RGBA = [40, 90, 220, 255], NEGRO: RGBA = [20, 20, 20, 255], BLANCO: RGBA = [255, 255, 255, 255];
const dentro = (x: number, y: number, cx: number, cy: number, r: number) => Math.hypot(x - cx, y - cy) <= r;
const leer = (ancho: number, alto: number, f: (x: number, y: number) => RGBA) => figuraDePixeles(pintar(ancho, alto, f), ancho, alto)!;
const params = (r: ReturnType<typeof leer>): Partial<ParamsDibujo> =>
  ({ figura: codificarFigura(r.figura), alturas: r.alturas, segundo: r.segundo, rellenar: r.rellenar });
const construir = (p: Partial<ParamsDibujo>): Pieza => dibujo.build(normalizarParametros(dibujo, p), { kit, fuente: fuenteCargada });
const codigos = (r: { informe: { avisos: { codigo: string }[] } }) => r.informe.avisos.map((a) => a.codigo);
const bloqueos = (r: ReturnType<typeof procesar>) => r.informe.avisos.filter((a) => a.gravedad === 'bloqueo');

describe('leer el dibujo', () => {
  it('con fondo transparente: silueta recortada, dos colores y el detalle encima', () => {
    const r = leer(300, 300, (x, y) => (dentro(x, y, 150, 150, 30) ? NEGRO : dentro(x, y, 150, 150, 100) ? AZUL : NADA));
    expect(r.figura.ancho).toBe(201);
    expect(r.figura.colores).toEqual(['#285adc', '#141414']);
    expect(r).toMatchObject({ alturas: '01', segundo: '01', rellenar: false });
  });

  it('con fondo blanco opaco (JPG) el fondo no forma parte de la figura', () => {
    const r = leer(300, 300, (x, y) => (dentro(x, y, 150, 150, 100) ? AZUL : BLANCO));
    expect(r.figura.colores).toEqual(['#285adc']);
    expect(r.figura.llena[0]).toBe(0);
  });

  it('un dibujo de solo líneas se rellena, y el interior queda por debajo de las líneas', () => {
    const r = leer(400, 400, (x, y) => (dentro(x, y, 200, 200, 180) && !dentro(x, y, 200, 200, 168) ? NEGRO : NADA));
    expect(r.rellenar).toBe(true);
    expect(r.figura.colores).toEqual(['#ffffff', '#141414']);
    expect(r.alturas).toBe('01');
    const centro = Math.floor(r.figura.alto / 2) * r.figura.ancho + Math.floor(r.figura.ancho / 2);
    expect(r.figura.llena[centro]).toBe(255);
    expect(r.figura.calada[centro]).toBe(0);
  });

  it('el borde suavizado entre dos colores no crea un color falso', () => {
    const mezcla = (t: number): RGBA => [40 * t + 255 * (1 - t), 90 * t + 230 * (1 - t), 220 * t + 40 * (1 - t), 255];
    const r = leer(300, 200, (x) => (x < 10 || x > 289 ? NADA : mezcla(Math.min(1, Math.max(0, (x - 149) / 3)))));
    expect(r.figura.colores).toHaveLength(2);
  });

  it('una imagen vacía no es un dibujo', () => {
    expect(figuraDePixeles(pintar(50, 50, () => NADA), 50, 50)).toBeNull();
    expect(figuraDePixeles(pintar(50, 50, () => BLANCO), 50, 50)).toBeNull();
  });

  it('se guarda y se recupera igual; un texto manipulado se rechaza', () => {
    const f = decodificarFigura(EJEMPLOS.gato.codigo)!;
    expect(Math.max(f.ancho, f.alto)).toBe(LADO_MAXIMO_FIGURA);
    expect(decodificarFigura(codificarFigura(f))).toEqual(f);
    const [a, , c, d, e] = EJEMPLOS.gato.codigo.split(':');
    for (const malo of ['', 'hola', [a, 240, c, d, e].join(':'), [a, 100, 100, d, e].join(':'), [a, 9999, c, d, e].join(':'),
      EJEMPLOS.gato.codigo.slice(0, -40), [a, 165, c, 'f08a2c', e].join(':'), [a, 165, c, d, '!!!!'].join(':')]) {
      expect(decodificarFigura(malo), malo.slice(0, 40)).toBeNull();
    }
    const r = procesar(wasm, dibujo, { figura: 'pf3dfig1:roto' });
    expect(codigos(r)).toContain('FIG_ROTA');
    expect(r.informe.imprimible).toBe(true);
  });

  it.each(Object.keys(EJEMPLOS) as EjemploId[])('el ejemplo %s trae una altura y un color por zona', (id) => {
    const n = cabeceraFigura(EJEMPLOS[id].codigo)!.colores.length;
    expect(EJEMPLOS[id].alturas).toHaveLength(n);
    expect(EJEMPLOS[id].segundo).toHaveLength(n);
  });
});

describe('inflar', () => {
  const disco = (lado: number, r: number) => Uint8Array.from({ length: lado * lado }, (_, i) =>
    Math.round(255 * Math.min(1, Math.max(0, r + 0.5 - Math.hypot((i % lado) - (lado - 1) / 2, Math.floor(i / lado) - (lado - 1) / 2)))));

  it('un círculo sale como una cúpula: √(1 − r²), algo más suave en el borde', () => {
    const f = inflar(disco(200, 95), 200, 200);
    for (const r of [0, 0.3, 0.6, 0.9]) {
      const i = Math.round((99.5 + r * 95) / f.paso) + 2, j = Math.round(99.5 / f.paso) + 2;
      const real = Math.hypot((i - 2) * f.paso - 99.5, (j - 2) * f.paso - 99.5) / 95;
      expect(f.altura[j * f.ancho + i]).toBeCloseTo((Math.sqrt(1 - real ** 2 + 0.0225) - 0.15) / (Math.sqrt(1.0225) - 0.15), 1);
    }
  });

  it('una parte fina sube menos que una ancha', () => {
    const c = new Uint8Array(200 * 100);
    for (let y = 0; y < 100; y++) for (let x = 0; x < 200; x++) if ((x < 100 && y > 5 && y < 95 && x > 5) || (x >= 100 && x < 195 && y > 40 && y < 60)) c[y * 200 + x] = 255;
    const f = inflar(c, 200, 100);
    const en = (x: number, y: number) => f.altura[(Math.round((99 - y) / f.paso) + 2) * f.ancho + Math.round(x / f.paso) + 2];
    expect(en(150, 50)).toBeGreaterThan(0.1);
    expect(en(150, 50)).toBeLessThan(en(50, 50) * 0.45);
  });

  it('la malla es un sólido válido con el volumen esperado', () => {
    conArena(() => {
      const m = mallaInflada(inflar(disco(200, 95), 200, 200), 0.2, 2, 10);
      const s = kit.solidoDeMalla(m.vertices, m.triangulos);
      expect(s.status()).toBe('NoError');
      const R = 19.1; // cilindro de 2 mm más la cúpula de 10 mm (0,624 de media)
      expect(s.volume() / (Math.PI * R * R * (2 + 0.624 * 10))).toBeCloseTo(1, 1);
      expect(s.boundingBox().max[2]).toBeCloseTo(12, 1);
    });
  });
});

describe('figura con volumen', () => {
  it('de partida: figura y peana, lista para imprimir y sin avisos', () => {
    const r = procesar(wasm, dibujo, {});
    expect(r.informe.avisos.map((a) => a.mensaje)).toEqual([]);
    expect(r.informe.piezas).toBe(2);
    expect(r.informe.triangulos).toBeLessThan(60_000);
    expect(r.montaje).toHaveLength(2);
  });

  it.each(Object.keys(EJEMPLOS) as EjemploId[])('%s: todos los estilos, por una y por dos caras, con y sin peana, en todos los tamaños', (id) => {
    const e = EJEMPLOS[id];
    for (const estilo of ESTILOS_VOLUMEN) for (const caras of ['una', 'dos'] as const) for (const peana of [true, false]) for (const tamano of [40, 85, 150]) {
      const r = procesar(wasm, dibujo, { figura: e.codigo, alturas: e.alturas, segundo: e.segundo, estilo, caras, peana, tamano, volumen: 30, texto: 'Ñandú' });
      const caso = `${estilo}/${caras}/${peana}/${tamano}`;
      expect(bloqueos(r), caso).toEqual([]);
      expect(r.informe.piezas, caso).toBe((caras === 'dos' ? 2 : 1) + (peana ? 1 : 0));
    }
  }, 120_000);

  it.each(ESTILOS_VOLUMEN)('%s: no necesita soportes (cada capa se apoya en la anterior)', (estilo) => {
    conArena(() => {
      const s = construir({ estilo, caras: 'dos', peana: true, alturas: '043' }).solido;
      const alto = s.boundingBox().max[2];
      for (let z = 0.1; z + 0.3 < alto; z += 0.3) {
        const aire = s.slice(z + 0.3).subtract(s.slice(z).offset(0.05, 'Round', 2, 16));
        expect(aire.isEmpty() ? 0 : aire.area(), `z=${z}`).toBeLessThan(0.05);
      }
    });
  });

  it('cada escalón de color sube lo pedido', () => {
    const alto = (alturas: string) => procesar(wasm, dibujo, { estilo: 'pisos', grosor: 5, escalon: 1.2, alturas, peana: false }).informe.dimensiones.z;
    expect(alto('000')).toBeCloseTo(5, 2);
    expect(alto('012')).toBeCloseTo(7.4, 2);
    expect(alto('004')).toBeCloseTo(9.8, 2);
  });

  it('las partes sueltas se unen y las motas se quitan', () => {
    const r = leer(400, 200, (x, y) => (dentro(x, y, 90, 100, 80) || dentro(x, y, 300, 100, 60) || dentro(x, y, 200, 20, 2) ? AZUL : NADA));
    const s = prepararSilueta(r.figura.llena, r.figura.ancho, r.figura.alto, 0.3);
    expect(s).toMatchObject({ puentes: 1, motas: 1 });
    const res = procesar(wasm, dibujo, { ...params(r), peana: false });
    expect(res.informe.piezas).toBe(1);
    expect(codigos(res)).toContain('FIG_PUENTES');
  });

  it('avisa si no hay fondo y si la figura tiene partes muy finas', () => {
    const foto = leer(200, 150, (x) => (x < 100 ? AZUL : NEGRO));
    // Todo el borde es del dibujo: el color del borde se toma como fondo y queda la otra mitad.
    expect(codigos(procesar(wasm, dibujo, params(foto)))).toContain('FIG_LLENA');
    const palo = leer(400, 400, (x, y) => (dentro(x, y, 200, 330, 60) || (Math.abs(x - 200) < 5 && y > 10 && y < 330) || (Math.abs(y - 100) < 5 && x > 20 && x < 380) ? AZUL : NADA));
    expect(codigos(procesar(wasm, dibujo, { ...params(palo), tamano: 60 }))).toContain('FIG_FINA');
  });

  it('a dos colores, los ojos y la boca van aparte y solo en la piel de delante', () => {
    const r = procesar(wasm, dibujo, { texto: 'MICHI' }, undefined, { dosColores: true });
    expect(r.partes).toBeDefined();
    const v = r.informe.dosColores!.volumenDetalleMm3;
    expect(v).toBeGreaterThan(20);
    expect(v).toBeLessThan(r.informe.volumenMm3 * 0.05);
  });

  // Los programas que sueldan los vértices iguales ven defectuosa una parte que se roza a sí misma.
  it.each<[EjemploId, Partial<ParamsDibujo>]>([
    ['gato', { segundo: '010000', tamano: 60, escalon: 1.2 }],
    ['gato', { texto: 'MICHI', caras: 'dos' }],
    ['dinosaurio', { segundo: '001100', tamano: 70 }],
    ['robot', { segundo: '001100', tamano: 60, escalon: 1.2, caras: 'dos' }],
    ['robot', { segundo: '001100', tamano: 95, escalon: 2 }],
  ])('a dos colores, ninguna parte se roza a sí misma (%s, %o)', (id, cambios) => {
    const { codigo, ...e } = EJEMPLOS[id];
    const r = procesar(wasm, dibujo, { figura: codigo, ...e, ...cambios }, undefined, { dosColores: true });
    expect(contarRoces(r.partes!.base)).toBe(0);
    expect(contarRoces(r.partes!.detalle)).toBe(0);
    expect(contarRoces(r.malla)).toBe(0);
  });

  it('al cambiar el tamaño se infla en proporción y siempre cabe en la cama', () => {
    const p = aplicarCambio(dibujo, normalizarParametros(dibujo, {}), 'tamano', 120);
    expect(p.volumen).toBe(21);
    const dos = aplicarCambio(dibujo, { ...p, tamano: 150 }, 'caras', 'dos');
    const r = procesar(wasm, dibujo, dos);
    expect(bloqueos(r)).toEqual([]);
    expect(dos.tamano).toBeGreaterThanOrEqual(80);
  });

  it('regenera rápido: el caso más pesado y, después, al cambiar solo el nombre (Node)', () => {
    procesar(wasm, dibujo, {});
    const p: Partial<ParamsDibujo> = { figura: EJEMPLOS.robot.codigo, alturas: EJEMPLOS.robot.alturas, segundo: EJEMPLOS.robot.segundo, caras: 'dos' };
    expect(procesar(wasm, dibujo, p, undefined, { dosColores: true }).milisegundos).toBeLessThan(1500);
    const entero = procesar(wasm, dibujo, p);
    expect(entero.milisegundos).toBeLessThan(500); // la figura ya está hecha: se reutiliza
    // Reutilizar no cambia la pieza.
    procesar(wasm, dibujo, {});
    expect(procesar(wasm, dibujo, p).informe.volumenMm3).toBeCloseTo(entero.informe.volumenMm3, 1);
  });
});

describe('montaje', () => {
  const montar = (s: Manifold, m: PiezaMontada): Manifold => {
    const [x0, y0, x1, y1] = m.caja;
    const trozo = s.intersect(kit.M.cube([x1 - x0, y1 - y0, 500]).translate([x0, y0, -1]));
    const [a, b, c, d, e, f, g, h, i] = m.giro;
    return trozo.transform([a, d, g, 0, b, e, h, 0, c, f, i, 0, ...m.mover, 1]);
  };

  it.each([['una', 'gato'], ['dos', 'gato'], ['una', 'dinosaurio'], ['dos', 'pulpo']] as const)(
    'por %s cara(s), %s: la pestaña entra en la ranura sin chocar, los pies apoyan y no se vuelca', (caras, id) => {
      conArena(() => {
        const e = EJEMPLOS[id];
        const { solido, montaje } = construir({ figura: e.codigo, alturas: e.alturas, segundo: e.segundo, caras, volumen: 30 });
        // Las cajas parten la cama sin perder ni repetir nada.
        const piezas = montaje!.map((m) => montar(solido, m));
        expect(piezas.reduce((t, p) => t + p.volume(), 0)).toBeCloseTo(solido.volume(), 0);
        const peana = piezas.at(-1)!;
        const figura = piezas.slice(0, -1);
        const techo = peana.boundingBox().max[2];
        for (const f of figura) {
          expect(f.intersect(peana).volume()).toBeLessThan(0.05);
          expect(f.boundingBox().min[2]).toBeCloseTo(techo - PESTANA.largo, 1);
        }
        if (figura.length === 2) expect(figura[0].intersect(figura[1]).volume()).toBeLessThan(0.05); // cara con cara
        // La ranura es justa: hinchando la pestaña la holgura, ya toca.
        const corte = kit.CS.union(figura.map((f) => f.slice(techo - 3)));
        const hueco = peana.slice(techo - 3);
        expect(corte.offset(HOLGURA * 1.5, 'Miter').intersect(hueco).area()).toBeGreaterThan(0);
        // Equilibrio: con el centro de masas dentro de la peana y margen para inclinarla 12°.
        const [cx, cy, cz] = centro(kit.M.union(piezas));
        const b = peana.boundingBox();
        const margen = Math.min(cx - b.min[0], b.max[0] - cx, cy - b.min[1], b.max[1] - cy);
        expect((Math.atan(margen / cz) * 180) / Math.PI).toBeGreaterThan(12);
      });
    });

  function centro(m: Manifold) {
    const { vertProperties: v, triVerts: t, numProp: n } = m.getMesh();
    let V = 0; const c = [0, 0, 0];
    for (let i = 0; i < t.length; i += 3) {
      const [a, b, d] = [t[i] * n, t[i + 1] * n, t[i + 2] * n];
      const w = v[a] * (v[b + 1] * v[d + 2] - v[b + 2] * v[d + 1]) - v[a + 1] * (v[b] * v[d + 2] - v[b + 2] * v[d]) + v[a + 2] * (v[b] * v[d + 1] - v[b + 1] * v[d]);
      V += w;
      for (let k = 0; k < 3; k++) c[k] += (w * (v[a + k] + v[b + k] + v[d + k])) / 4;
    }
    return c.map((x) => x / V);
  }

  it('sin peana y por una cara no hay nada que montar', () => {
    expect(procesar(wasm, dibujo, { peana: false }).montaje).toBeUndefined();
  });
});
