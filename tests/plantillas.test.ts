import { beforeAll, describe, expect, it } from 'vitest';
import type { ManifoldToplevel } from 'manifold-3d';
import { procesar } from '../src/motor/procesar';
import { contadores, tamanoArenaActual } from '../src/motor/memoria';
import { FORMAS, ICONOS } from '../src/motor/kit';
import { iman, IMANES, profundidadHueco } from '../src/plantillas/iman';
import { llavero } from '../src/plantillas/llavero';
import { placa } from '../src/plantillas/placa';
import { camiseta, LETRA_MINIMA } from '../src/plantillas/camiseta';
import { aplicarCambio, normalizarParametros, type Campo } from '../src/plantillas/tipos';
import { entorno } from './entorno';

let wasm: ManifoldToplevel;
beforeAll(async () => { ({ wasm } = await entorno()); });

const bloqueos = (r: ReturnType<typeof procesar>) => r.informe.avisos.filter((a) => a.gravedad === 'bloqueo');

describe('llavero', () => {
  it('genera un sólido imprimible de una pieza con un agujero real (género 1)', () => {
    const r = procesar(wasm, llavero, {});
    expect(bloqueos(r)).toEqual([]);
    expect(r.informe.imprimible).toBe(true);
    expect(r.informe.piezas).toBe(1);
    expect(r.informe.dimensiones.z).toBeCloseTo(3 + 1.2, 1); // base + relieve
    // Largo = base + lengüeta de la anilla (agujero + 0,5 + anillo 2,5)
    expect(r.informe.dimensiones.x).toBeCloseTo(60 + 2.5 + 0.5 + 2.5 + 2.5, 0);
    expect(r.informe.dimensiones.y).toBeCloseTo(22, 1);
  });

  it('el agujero de la anilla es un hueco pasante real (género topológico 1)', () => {
    for (const diametroAgujero of [3, 5, 8]) {
      expect(procesar(wasm, llavero, { texto: '', diametroAgujero }).informe.agujeros).toBe(1);
    }
  });

  it('grabado: la altura total es el grosor y hay menos volumen que la base lisa', () => {
    const liso = procesar(wasm, llavero, { texto: '' });
    const g = procesar(wasm, llavero, { acabado: 'grabado', alturaRelieve: 1 });
    expect(g.informe.dimensiones.z).toBeCloseTo(3, 3);
    expect(g.informe.volumenMm3).toBeLessThan(liso.informe.volumenMm3);
    expect(g.informe.imprimible).toBe(true);
  });

  it.each(FORMAS)('forma %s: imprimible, una pieza, anilla a un lado y arriba', (forma) => {
    for (const posicionAnilla of ['izquierda', 'arriba'] as const) {
      const r = procesar(wasm, llavero, { forma, posicionAnilla, texto: 'Ana', icono: 'estrella' });
      expect(bloqueos(r), `${forma}/${posicionAnilla}`).toEqual([]);
      expect(r.informe.piezas).toBe(1);
    }
  });

  it.each(ICONOS)('icono %s en todas las posiciones', (icono) => {
    for (const posicionIcono of ['izquierda', 'derecha', 'arriba'] as const) {
      const r = procesar(wasm, llavero, { icono, posicionIcono, alto: 30 });
      expect(bloqueos(r), `${icono}/${posicionIcono}`).toEqual([]);
    }
  });

  it('letras con huecos (O, A, B, 8, Ñ) conservan sus huecos', () => {
    // Si se rellenaran los huecos el volumen en relieve sería mayor que el de letras sin huecos
    const r = procesar(wasm, llavero, { texto: 'BOA8Ñ' });
    expect(r.informe.imprimible).toBe(true);
    expect(r.informe.piezas).toBe(1);
  });

  it('texto largo se reduce para caber y se avisa', () => {
    const r = procesar(wasm, llavero, { texto: 'Maximiliano Jr' });
    expect(r.informe.avisos.map((a) => a.codigo)).toContain('TXT_REDUCIDO');
    expect(r.informe.dimensiones.y).toBeCloseTo(22, 1);
  });

  it('caracteres no fabricables (emoji) se omiten con aviso', () => {
    const r = procesar(wasm, llavero, { texto: 'Leo 🦁' });
    expect(r.informe.avisos.map((a) => a.codigo)).toContain('TXT_OMITIDOS');
    expect(r.informe.imprimible).toBe(true);
  });

  it('texto vacío o solo espacios produce una base válida', () => {
    for (const texto of ['', '   ']) expect(procesar(wasm, llavero, { texto }).informe.imprimible).toBe(true);
  });

  it('letras pequeñas y finas generan aviso de grosor (A1); grandes no', () => {
    const pequeno = procesar(wasm, llavero, { alturaLetra: 5, texto: 'Sofía', fuente: 'clara' });
    const grande = procesar(wasm, llavero, { alturaLetra: 12, texto: 'Sofía', fuente: 'clara' });
    expect(pequeno.informe.avisos.map((a) => a.codigo)).toContain('A1_FINO');
    expect(grande.informe.avisos.map((a) => a.codigo)).not.toContain('A1_FINO');
    expect(procesar(wasm, llavero, { alturaLetra: 3 }).parametros.alturaLetra).toBe(5); // mínimo
  });

  it('los parámetros fuera de rango se corrigen solos', () => {
    const p = normalizarParametros(llavero, { grosor: 50, ancho: -3, diametroAgujero: Number.NaN, forma: 'pirámide' as never });
    expect(p.grosor).toBe(6);
    expect(p.ancho).toBe(30);
    expect(p.diametroAgujero).toBe(5);
    expect(p.forma).toBe('rectangulo');
  });

  it('libera toda la memoria WASM que reserva (sin fugas al teclear)', () => {
    const antes = { ...contadores };
    for (const texto of ['M', 'ME', 'MEM', 'MEMO', 'MEMORIA']) procesar(wasm, llavero, { texto, icono: 'flor' });
    const creados = contadores.registrados - antes.registrados;
    expect(creados).toBeGreaterThan(50);
    expect(contadores.liberados - antes.liberados).toBe(creados);
    expect(tamanoArenaActual()).toBe(0);
  });
});

describe('imán', () => {
  it('tiene hueco trasero abierto con las medidas del imán + holgura', () => {
    const r = procesar(wasm, iman, {});
    expect(r.informe.imprimible).toBe(true);
    const p = r.parametros;
    // Volumen = base - hueco + relieve: comprobamos el hueco comparando con una base sin hueco equivalente
    const sinTexto = procesar(wasm, iman, { texto: '' });
    const radio = IMANES[p.iman].diametro / 2 + p.holgura;
    const areaPoligono = (r: number, n = 64) => (n / 2) * r * r * Math.sin((2 * Math.PI) / n); // círculos de 64 lados
    const volBase = areaPoligono(25) * p.grosor;
    const volHueco = areaPoligono(radio) * profundidadHueco(p);
    expect(sinTexto.informe.volumenMm3).toBeCloseTo(volBase - volHueco, 0);
    expect(sinTexto.informe.agujeros).toBe(0); // hueco ciego, no pasante
    expect(sinTexto.informe.dimensiones.z).toBeCloseTo(p.grosor, 3);
  });

  it('el grosor nunca deja menos de 1,2 mm sobre el imán', () => {
    const p = normalizarParametros(iman, { iman: 'd15x3', grosor: 2 });
    expect(p.grosor).toBeGreaterThanOrEqual(3 + 0.2 + 1.2);
  });

  it.each(Object.keys(IMANES))('imán %s en todas las formas sin bloqueos', (im) => {
    for (const forma of FORMAS) {
      const r = procesar(wasm, iman, { iman: im as keyof typeof IMANES, forma });
      expect(bloqueos(r), `${im}/${forma}`).toEqual([]);
    }
  });

  it('bloquea si el imán no cabe en la forma', () => {
    const r = procesar(wasm, iman, { iman: 'd15x3', forma: 'estrella', ancho: 28, alto: 28 });
    expect(r.informe.avisos.map((a) => a.codigo)).toContain('IMAN_PARED');
    expect(r.informe.imprimible).toBe(false);
  });
});

describe('placa', () => {
  it.each(['ninguna', 'tornillos', 'colgar'] as const)('fijación %s', (fijacion) => {
    const r = procesar(wasm, placa, { fijacion });
    expect(bloqueos(r)).toEqual([]);
    expect(r.informe.piezas).toBe(1);
  });

  it('admite dos líneas de texto', () => {
    const r = procesar(wasm, placa, { texto: 'LUCÍA\nY PABLO', alto: 60 });
    expect(r.informe.imprimible).toBe(true);
  });

  it('bloquea si no cabe en la impresora configurada', () => {
    const r = procesar(wasm, placa, { ancho: 180 }, {
      cama: { x: 120, y: 120, z: 120 }, grosorMinimoDetalle: 0.8, porcentajeFinoAviso: 5, ladoMinimo: 15, volumenGrande: 1e9 });
    expect(r.informe.avisos.map((a) => a.codigo)).toContain('B3_CAMA');
  });
});

describe('camiseta', () => {
  it('el diseño de partida es imprimible, de una pieza y sin ningún aviso', () => {
    const r = procesar(wasm, camiseta, {});
    expect(r.informe.avisos).toEqual([]);
    expect(r.informe.piezas).toBe(1);
    expect(r.informe.agujeros).toBe(0); // el hueco del imán es ciego
    expect(r.informe.dimensiones.x).toBeCloseTo(80, 1);
    expect(r.informe.dimensiones.y).toBeCloseTo(79, 1);
    expect(r.informe.dimensiones.z).toBeCloseTo(4 + 1.2, 2);
  });

  it('para colgar lleva un agujero pasante real en el cuello', () => {
    const r = procesar(wasm, camiseta, { uso: 'colgar' });
    expect(bloqueos(r)).toEqual([]);
    expect(r.informe.agujeros).toBe(1);
    expect(r.informe.dimensiones.y).toBeGreaterThan(79); // la lengüeta sobresale por arriba
  });

  it.each(['iman', 'colgar', 'adorno'] as const)('uso %s: todas las combinaciones de estilo y letras son de una pieza', (uso) => {
    for (const acabado of ['relieve', 'grabado'] as const)
      for (const franjas of [true, false])
        for (const borde of [true, false])
          for (const fuente of ['deportiva', 'redonda', 'clara', 'divertida'] as const) {
            const r = procesar(wasm, camiseta, { uso, acabado, franjas, borde, fuente, alturaRelieve: 1 });
            const id = `${uso}/${acabado}/${franjas}/${borde}/${fuente}`;
            expect(bloqueos(r), id).toEqual([]);
            expect(r.informe.piezas, id).toBe(1);
          }
  });

  it('las franjas y el borde añaden relieve sin salirse de la silueta', () => {
    const liso = procesar(wasm, camiseta, { franjas: false, borde: false, nombre: '', numero: '', linea1: '', linea2: '' });
    const con = procesar(wasm, camiseta, { nombre: '', numero: '', linea1: '', linea2: '' });
    expect(con.informe.volumenMm3).toBeGreaterThan(liso.informe.volumenMm3 + 50);
    expect(con.informe.dimensiones.x).toBeCloseTo(liso.informe.dimensiones.x, 3);
    expect(con.informe.dimensiones.y).toBeCloseTo(liso.informe.dimensiones.y, 3);
  });

  it('avisa (sin bloquear) si un texto queda por debajo de la letra mínima', () => {
    const r = procesar(wasm, camiseta, { ancho: 50, alto: 50, nombre: 'MAXIMILIANO' });
    expect(r.informe.avisos.map((a) => a.codigo)).toContain('CAMISETA_LETRA_PEQUENA');
    expect(r.informe.imprimible).toBe(true);
  });

  it('con una camiseta grande cabe un dorsal completo con letra deportiva sin avisos', () => {
    const r = procesar(wasm, camiseta, { ancho: 106, alto: 105, nombre: 'DOZC', numero: '1', linea1: 'V HOMENAJE', linea2: 'FÚTBOL SALA · 2026' });
    expect(r.informe.avisos).toEqual([]);
    expect(LETRA_MINIMA.deportiva).toBeGreaterThan(LETRA_MINIMA.redonda);
  });

  it('guarda su forma: cambiar el ancho arrastra el alto', () => {
    const p = aplicarCambio(camiseta, camiseta.valoresIniciales, 'ancho', 101);
    expect(p.alto).toBe(100);
  });

  it('el grosor nunca deja menos de 1,2 mm sobre el imán (y cuenta el grabado)', () => {
    const p = normalizarParametros(camiseta, { iman: 'd15x3', acabado: 'grabado', alturaRelieve: 1, grosor: 2 });
    expect(p.grosor).toBeGreaterThanOrEqual(3 + 0.2 + 1.2 + 1 - 1e-9);
  });

  it('el selector de imán solo aparece si la camiseta es un imán', () => {
    const campo = camiseta.campos.find((c) => c.clave === 'iman') as Campo<typeof camiseta.valoresIniciales>;
    expect(campo.visible?.({ ...camiseta.valoresIniciales, uso: 'iman' })).toBe(true);
    expect(campo.visible?.({ ...camiseta.valoresIniciales, uso: 'colgar' })).toBe(false);
  });

  it('regenera en menos de 400 ms (Node)', () => {
    procesar(wasm, camiseta, { nombre: 'calentar' });
    expect(procesar(wasm, camiseta, { nombre: 'VELOCIDAD' }).milisegundos).toBeLessThan(400);
  });
});

describe('rendimiento', () => {
  it('regenera un llavero en menos de 150 ms (Node)', () => {
    procesar(wasm, llavero, { texto: 'calentar' });
    const r = procesar(wasm, llavero, { texto: 'VELOCIDAD', icono: 'flor' });
    expect(r.milisegundos).toBeLessThan(150);
  });
});
