// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Imagen propia: rejilla en texto, contornos y piezas imprimibles en llavero, imán y placa. */
import { beforeAll, describe, expect, it } from 'vitest';
import type { ManifoldToplevel } from 'manifold-3d';
import { procesar } from '../src/motor/procesar';
import { areaConSigno } from '../src/motor/geometria2d';
import {
  codificarImagen, contornosImagen, decodificarImagen, fraccionDibujo, LADO_MAXIMO_IMAGEN, nivelRecomendado, type RejillaImagen,
} from '../src/motor/imagen';
import { contadores } from '../src/motor/memoria';
import { conArena } from '../src/motor/memoria';
import { PLANTILLAS } from '../src/plantillas/registro';
import { normalizarParametros, type Plantilla } from '../src/plantillas/tipos';
import { entorno } from './entorno';
import type { Kit } from '../src/motor/kit';

let wasm: ManifoldToplevel;
let kit: Kit;
beforeAll(async () => { ({ wasm, kit } = await entorno()); });

/** Rejilla de prueba: tinta = f(x, y) con bordes suavizados (como una imagen real). */
function rejilla(ancho: number, alto: number, f: (x: number, y: number) => number): RejillaImagen {
  const tinta = new Uint8Array(ancho * alto);
  for (let y = 0; y < alto; y++) for (let x = 0; x < ancho; x++) tinta[y * ancho + x] = Math.round(255 * Math.min(1, Math.max(0, f(x, y))));
  return { ancho, alto, tinta };
}
/** Disco de radio r centrado (borde de 1 px de transición). */
const disco = (n: number, r: number) => rejilla(n, n, (x, y) => r + 0.5 - Math.hypot(x - (n - 1) / 2, y - (n - 1) / 2));
/** Anillo (tiene un hueco). */
const anillo = (n: number, r1: number, r2: number) => rejilla(n, n, (x, y) => {
  const d = Math.hypot(x - (n - 1) / 2, y - (n - 1) / 2);
  return Math.min(r2 + 0.5 - d, d - r1 + 0.5);
});
/** Letra «L» gruesa en la parte de arriba a la izquierda (para comprobar la orientación). */
const ele = rejilla(60, 60, (x, y) => ((x >= 5 && x < 20 && y >= 5 && y < 55) || (x >= 5 && x < 45 && y >= 40 && y < 55) ? 1 : 0));

const area = (c: [number, number][][]) => c.reduce((s, p) => s + areaConSigno(p), 0);

describe('rejilla en texto', () => {
  it('ida y vuelta sin perder nada', () => {
    const r = anillo(37, 6, 15);
    const v = decodificarImagen(codificarImagen(r))!;
    expect(v.ancho).toBe(37);
    expect(v.alto).toBe(37);
    expect([...v.tinta]).toEqual([...r.tinta]);
  });

  it('no confía en el texto: rechaza lo que no cuadra', () => {
    const bueno = codificarImagen(disco(20, 6));
    for (const malo of ['', 'hola', bueno.replace('pf3dimg1', 'otro'), bueno.replace(':20:20:', ':21:20:'),
      bueno.replace(':20:20:', `:${LADO_MAXIMO_IMAGEN + 1}:20:`), bueno.slice(0, -4), `${bueno}====`, bueno.replace(/A/g, '*'), 'pf3dimg1:1e3:2:AAAA']) {
      expect(decodificarImagen(malo)).toBeNull();
    }
  });

  it('el nivel recomendado separa dibujo y fondo', () => {
    const r = disco(50, 18);
    const n = nivelRecomendado(r.tinta);
    expect(n).toBeGreaterThanOrEqual(5);
    expect(n).toBeLessThanOrEqual(95);
    expect(fraccionDibujo(r, n, false)).toBeCloseTo((Math.PI * 18.5 ** 2) / 2500, 1);
  });
});

describe('contornos', () => {
  it('un disco da un contorno antihorario con el área del círculo', () => {
    const c = contornosImagen(disco(60, 20), 50, false);
    expect(c).toHaveLength(1);
    expect(areaConSigno(c[0])).toBeGreaterThan(0);
    expect(area(c)).toBeCloseTo(Math.PI * 20 ** 2, -1);
  });

  it('un anillo da el exterior antihorario y el hueco horario', () => {
    const c = contornosImagen(anillo(60, 10, 22), 50, false);
    expect(c).toHaveLength(2);
    const signos = c.map((p) => Math.sign(areaConSigno(p))).sort();
    expect(signos).toEqual([-1, 1]);
    expect(area(c)).toBeCloseTo(Math.PI * (22 ** 2 - 10 ** 2), -1);
  });

  it('«Al revés» convierte el fondo en dibujo (cuadrado con un hueco)', () => {
    const c = contornosImagen(disco(40, 10), 50, true);
    expect(c).toHaveLength(2);
    expect(area(c)).toBeCloseTo(40 * 40 - Math.PI * 10 ** 2, -1);
  });

  it('la imagen no sale girada ni de espejo: la fila de arriba queda arriba', () => {
    const c = contornosImagen(ele, 50, false).flat();
    // El trazo horizontal de la «L» (filas 40-54 de la imagen) está abajo: y pequeña.
    const ys = c.map((p) => p[1]);
    const xs = c.map((p) => p[0]);
    const anchoAbajo = c.filter((p) => p[1] < 15).map((p) => p[0]);
    expect(Math.min(...ys)).toBeLessThan(6);
    expect(Math.max(...ys)).toBeGreaterThan(53);
    expect(Math.max(...anchoAbajo)).toBeGreaterThan(40);
    expect(Math.min(...xs)).toBeLessThan(5);
  });

  it('el kit la convierte en perfil del tamaño pedido sin deformarla y sin fugas de memoria', () => {
    const codigo = codificarImagen(rejilla(80, 40, (x, y) => (x > 4 && x < 75 && y > 4 && y < 35 ? 1 : 0)));
    const antes = contadores.registrados - contadores.liberados;
    const t = conArena(() => kit.tamano(kit.imagen(codigo, 50, false, 20)));
    expect(t.ancho).toBeCloseTo(20, 1);
    expect(t.alto).toBeCloseTo(20 * 30 / 70, 0);
    expect(contadores.registrados - contadores.liberados).toBe(antes);
  });

  it('quita motas y trazos que la impresora no puede hacer', () => {
    // Un punto suelto de 1 px en una imagen de 160 px, metida en 16 mm: 0,1 mm. Se elimina.
    const codigo = codificarImagen(rejilla(160, 160, (x, y) => ((x === 20 && y === 20) || Math.hypot(x - 100, y - 100) < 40 ? 1 : 0)));
    const trozos = conArena(() => kit.imagen(codigo, 50, false, 16).decompose().length);
    expect(trozos).toBe(1);
  });
});

const CON_DIBUJO = ['llavero', 'iman', 'placa'];
const plantilla = (id: string) => PLANTILLAS[id] as Plantilla<Record<string, unknown>>;
type R = ReturnType<typeof procesar>;
const codigos = (r: R) => r.informe.avisos.map((a) => a.codigo);

describe.each(CON_DIBUJO)('plantilla %s con imagen propia', (id) => {
  const pl = plantilla(id);
  const codigo = codificarImagen(anillo(90, 14, 40));

  it('tiene la opción «Mi imagen» y los controles de la imagen', () => {
    const icono = pl.campos.find((c) => c.clave === 'icono');
    expect(icono?.tipo === 'opcion' && icono.opciones.some((o) => o.valor === 'imagen')).toBe(true);
    const campo = pl.campos.find((c) => c.tipo === 'imagen');
    expect(campo?.visible?.({ ...pl.valoresIniciales, icono: 'imagen' })).toBe(true);
    expect(campo?.visible?.({ ...pl.valoresIniciales, icono: 'estrella' })).toBe(false);
  });

  it.each(['relieve', 'grabado'])('acabado %s: una sola pieza válida y descargable', (acabado) => {
    for (const posicionIcono of ['izquierda', 'arriba', 'libre']) {
      const r = procesar(wasm, pl, { icono: 'imagen', imagen: codigo, posicionIcono, acabado, alturaRelieve: 1 });
      expect(r.informe.imprimible, `${posicionIcono}: ${codigos(r)}`).toBe(true);
      expect(r.informe.piezas).toBe(1);
      expect(codigos(r).filter((c) => c.startsWith('IMG_'))).toEqual([]);
      if (posicionIcono === 'libre') expect(r.plano?.movil?.nombre).toBe('dibujo');
    }
  });

  it('la imagen cambia la geometría real (relieve: más volumen que sin dibujo)', () => {
    const sin = procesar(wasm, pl, { icono: 'ninguno', texto: '' });
    const con = procesar(wasm, pl, { icono: 'imagen', imagen: codigo, acabado: 'relieve', texto: '' });
    expect(con.informe.volumenMm3).toBeGreaterThan(sin.informe.volumenMm3 + 5);
    // «Al revés» da otro dibujo distinto (cuadrado con agujero): otro volumen.
    const reves = procesar(wasm, pl, { icono: 'imagen', imagen: codigo, acabado: 'relieve', texto: '', imagenAlReves: true });
    expect(Math.abs(reves.informe.volumenMm3 - con.informe.volumenMm3)).toBeGreaterThan(1);
  });

  it('a dos colores, la imagen va en el segundo color', () => {
    const r = procesar(wasm, pl, { icono: 'imagen', imagen: codigo, texto: '' }, undefined, { dosColores: true });
    expect(r.partes).toBeDefined();
    expect(r.informe.dosColores!.volumenDetalleMm3).toBeGreaterThan(5);
  });

  it('explica lo que pasa: sin imagen, imagen vacía o llena', () => {
    const sin = procesar(wasm, pl, { icono: 'imagen' });
    expect(codigos(sin)).toContain('IMG_FALTA');
    expect(sin.informe.imprimible).toBe(true);
    // Sin imagen el texto usa toda la zona (no se reserva sitio para un dibujo vacío).
    const nada = procesar(wasm, pl, { icono: 'ninguno' });
    expect(sin.informe.volumenMm3).toBeCloseTo(nada.informe.volumenMm3, 0);
    const blanca = codificarImagen(rejilla(20, 20, () => 0));
    expect(codigos(procesar(wasm, pl, { icono: 'imagen', imagen: blanca }))).toContain('IMG_VACIA');
    expect(codigos(procesar(wasm, pl, { icono: 'imagen', imagen: blanca, imagenAlReves: true }))).toContain('IMG_LLENA');
  });

  it('un archivo con una imagen estropeada se abre sin imagen', () => {
    const p = normalizarParametros(pl, { icono: 'imagen', imagen: 'pf3dimg1:9:9:xx', nivelImagen: 400 });
    expect(p.imagen).toBe('');
    expect(p.nivelImagen).toBe(95);
  });
});

describe('lectura de píxeles (lo que hace la interfaz con el archivo)', () => {
  // Importación diferida: el módulo es de la interfaz pero esta parte es pura.
  const pixeles = (ancho: number, alto: number, f: (x: number, y: number) => [number, number, number, number]) => {
    const d = new Uint8ClampedArray(ancho * alto * 4);
    for (let y = 0; y < alto; y++) for (let x = 0; x < ancho; x++) d.set(f(x, y), (y * ancho + x) * 4);
    return d;
  };

  it('con fondo transparente, el dibujo es lo que no es transparente (aunque sea blanco)', async () => {
    const { rejillaDePixeles } = await import('../src/app/editor/leerImagen');
    const d = pixeles(100, 100, (x, y) => (Math.hypot(x - 50, y - 50) < 30 ? [255, 255, 255, 255] : [0, 0, 0, 0]));
    const { rejilla, nivel } = rejillaDePixeles(d, 100, 100);
    // Recortado a la caja del círculo (60 px + margen).
    expect(rejilla.ancho).toBeGreaterThanOrEqual(60);
    expect(rejilla.ancho).toBeLessThanOrEqual(64);
    expect(fraccionDibujo(rejilla, nivel, false)).toBeCloseTo(Math.PI / 4, 1);
  });

  it('sin transparencia, el dibujo es lo oscuro; se reduce a 160 px como mucho sin deformar', async () => {
    const { rejillaDePixeles } = await import('../src/app/editor/leerImagen');
    const d = pixeles(480, 240, (x, y) => (x > 40 && x < 440 && y > 20 && y < 220 ? [20, 60, 30, 255] : [255, 255, 255, 255]));
    const { rejilla, nivel } = rejillaDePixeles(d, 480, 240);
    expect(Math.max(rejilla.ancho, rejilla.alto)).toBe(LADO_MAXIMO_IMAGEN);
    expect(rejilla.ancho / rejilla.alto).toBeCloseTo(2, 1);
    expect(fraccionDibujo(rejilla, nivel, false)).toBeGreaterThan(0.95);
  });

  it('una imagen en blanco se explica', async () => {
    const { ErrorImagen, rejillaDePixeles } = await import('../src/app/editor/leerImagen');
    expect(() => rejillaDePixeles(pixeles(10, 10, () => [255, 255, 255, 255]), 10, 10)).toThrow(ErrorImagen);
  });
});
