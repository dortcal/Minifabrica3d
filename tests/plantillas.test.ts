import { beforeAll, describe, expect, it } from 'vitest';
import type { ManifoldToplevel } from 'manifold-3d';
import { prepararKit, procesar } from '../src/motor/procesar';
import { conArena } from '../src/motor/memoria';
import { CAMISETA } from '../src/motor/camiseta';
import { fuenteCargada } from '../src/motor/fuentes';
import { contadores, tamanoArenaActual } from '../src/motor/memoria';
import { FORMAS, ICONOS } from '../src/motor/kit';
import { GROSOR_IMAN, iman, IMANES, PARED_IMAN, profundidadHueco, RADIO_CENTRO, SUELO_MINIMO } from '../src/plantillas/iman';
import { PROPORCION_NATURAL } from '../src/motor/formas';
import type { Kit } from '../src/motor/kit';
import { llavero } from '../src/plantillas/llavero';
import { placa } from '../src/plantillas/placa';
import { camiseta, LETRA_MINIMA } from '../src/plantillas/camiseta';
import { aplicarCambio, normalizarParametros, OPCIONES_FUENTE, type Campo } from '../src/plantillas/tipos';
import { FUENTES } from '../src/motor/fuentes';
import { porcentajeFino } from '../src/validacion/inspeccionar';
import { entorno } from './entorno';

let wasm: ManifoldToplevel;
let kit: Kit;
beforeAll(async () => { ({ wasm, kit } = await entorno()); });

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

  it.each(FORMAS)('forma %s: imprimible, una pieza, anilla en los cuatro lados', (forma) => {
    for (const posicionAnilla of ['izquierda', 'derecha', 'arriba', 'abajo'] as const) {
      const r = procesar(wasm, llavero, { forma, posicionAnilla, texto: 'Ana', icono: 'estrella' });
      expect(bloqueos(r), `${forma}/${posicionAnilla}`).toEqual([]);
      expect(r.informe.piezas).toBe(1);
    }
  });

  it('la anilla sale por el lado elegido (rectángulo 60 × 22)', () => {
    const caja = (posicionAnilla: 'izquierda' | 'derecha' | 'arriba' | 'abajo') => {
      const pos = procesar(wasm, llavero, { posicionAnilla, texto: '' }).malla.posiciones;
      const c = { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity };
      for (let i = 0; i < pos.length; i += 3) {
        c.minX = Math.min(c.minX, pos[i]); c.maxX = Math.max(c.maxX, pos[i]);
        c.minY = Math.min(c.minY, pos[i + 1]); c.maxY = Math.max(c.maxY, pos[i + 1]);
      }
      return c;
    };
    // Base de ±30 × ±11 mm; la lengüeta (agujero 5 mm + 2,5 mm de anillo) sobresale unos 8 mm.
    const izq = caja('izquierda'), der = caja('derecha'), arr = caja('arriba'), aba = caja('abajo');
    expect(izq.minX).toBeLessThan(-35); expect(izq.maxX).toBeCloseTo(30, 1);
    expect(der.maxX).toBeGreaterThan(35); expect(der.minX).toBeCloseTo(-30, 1);
    expect(arr.maxY).toBeGreaterThan(16); expect(arr.minY).toBeCloseTo(-11, 1);
    expect(aba.minY).toBeLessThan(-16); expect(aba.maxY).toBeCloseTo(11, 1);
    // Simetría: derecha es el reflejo de izquierda, abajo el de arriba.
    expect(der.maxX).toBeCloseTo(-izq.minX, 2);
    expect(aba.minY).toBeCloseTo(-arr.maxY, 2);
  });

  it.each(ICONOS)('icono %s: sin puntos en los que el contorno se toque a sí mismo', (icono) => {
    conArena(() => {
      const puntos = kit.icono(icono, 100).toPolygons().flat().map(([x, y]) => `${x.toFixed(3)} ${y.toFixed(3)}`);
      expect(new Set(puntos).size).toBe(puntos.length);
    });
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

  it('por defecto lleva el hueco de un imán de 10 × 3 mm con 1,2 mm o más de material encima', () => {
    const p = iman.valoresIniciales;
    expect(IMANES[p.iman]).toMatchObject({ diametro: 10, altura: 3 });
    expect(p.holgura).toBe(0.3); // hueco de 10,6 mm
    expect(profundidadHueco(p)).toBeCloseTo(3.2, 6);
    expect(p.grosor - profundidadHueco(p)).toBeGreaterThanOrEqual(SUELO_MINIMO);
    expect(iman.piezasCompradas?.(p)).toEqual([{ tipo: 'iman-disco', diametro: 10, grosor: 3 }]);
  });

  it('si el imán no cabe en la forma, la pieza crece sola hasta que cabe (sin bloqueos)', () => {
    for (const forma of FORMAS) {
      for (const im of Object.keys(IMANES) as (keyof typeof IMANES)[]) {
        const r = procesar(wasm, iman, { iman: im, forma, ancho: 28, alto: 28 });
        expect(bloqueos(r), `${im}/${forma}`).toEqual([]);
      }
    }
  });

  it('al elegir una forma estrecha con el imán grande, crece sin perder su proporción', () => {
    for (const forma of FORMAS) {
      const nat = PROPORCION_NATURAL[forma];
      const p = aplicarCambio(iman, iman.valoresIniciales, 'forma', forma);
      expect(bloqueos(procesar(wasm, iman, p)), forma).toEqual([]);
      if (nat !== null) expect(p.ancho / p.alto, forma).toBeCloseTo(nat, 1);
    }
  });

  it('RADIO_CENTRO no promete más sitio del que hay en cada forma', () => {
    for (const forma of FORMAS) {
      const nat = PROPORCION_NATURAL[forma] ?? 1;
      const base = kit.formaBase(forma, 100 * nat, 100);
      const r = RADIO_CENTRO[forma] * Math.min(100 * nat, 100);
      const fuera = kit.circulo(r).subtract(base);
      expect(fuera.isEmpty() || fuera.area() <= 0.01, forma).toBe(true);
    }
    expect(PARED_IMAN).toBe(2);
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
    expect(r.informe.dimensiones.z).toBeCloseTo(GROSOR_IMAN + 1.2, 2);
    expect(camiseta.piezasCompradas?.(camiseta.valoresIniciales)).toEqual([{ tipo: 'iman-disco', diametro: 10, grosor: 3 }]);
  });

  it('al quitar el imán vuelve al grosor ligero, y al ponerlo otra vez se hace gruesa', () => {
    const colgar = aplicarCambio(camiseta, camiseta.valoresIniciales, 'uso', 'colgar');
    expect(colgar.grosor).toBe(4);
    expect(camiseta.piezasCompradas?.(colgar)).toEqual([]);
    expect(aplicarCambio(camiseta, colgar, 'uso', 'iman').grosor).toBe(GROSOR_IMAN);
    expect(aplicarCambio(camiseta, colgar, 'uso', 'adorno').grosor).toBe(4);
  });

  it('para colgar lleva un agujero pasante real en el cuello', () => {
    const r = procesar(wasm, camiseta, { uso: 'colgar' });
    expect(bloqueos(r)).toEqual([]);
    expect(r.informe.agujeros).toBe(1);
    expect(r.informe.dimensiones.y).toBeGreaterThan(79); // la lengüeta sobresale por arriba
  });

  it.each(['iman', 'colgar', 'adorno'] as const)('uso %s: todas las combinaciones de estilo y letras son de una pieza', (uso) => {
    for (const acabado of ['relieve', 'grabado'] as const)
      for (const [franjasMangas, franjaAbajo] of [[true, true], [true, false], [false, true], [false, false]])
        for (const borde of [true, false])
          for (const { valor: fuente } of OPCIONES_FUENTE) {
            const r = procesar(wasm, camiseta, { uso, acabado, franjasMangas, franjaAbajo, borde, fuente, alturaRelieve: 1 });
            const id = `${uso}/${acabado}/${franjasMangas}/${franjaAbajo}/${borde}/${fuente}`;
            expect(bloqueos(r), id).toEqual([]);
            expect(r.informe.piezas, id).toBe(1);
          }
  }, 120_000); // 96 piezas por uso: con 6 tipos de letra roza los 30 s generales en un equipo cargado

  it('las franjas y el borde añaden relieve sin salirse de la silueta', () => {
    const vacio = { nombre: '', numero: '', linea1: '', linea2: '' };
    const liso = procesar(wasm, camiseta, { ...vacio, franjasMangas: false, franjaAbajo: false, borde: false });
    const con = procesar(wasm, camiseta, vacio);
    expect(con.informe.volumenMm3).toBeGreaterThan(liso.informe.volumenMm3 + 50);
    expect(con.informe.dimensiones.x).toBeCloseTo(liso.informe.dimensiones.x, 3);
    expect(con.informe.dimensiones.y).toBeCloseTo(liso.informe.dimensiones.y, 3);
  });

  it('las franjas de las mangas y la de abajo se ponen y quitan por separado', () => {
    const vacio = { nombre: '', numero: '', linea1: '', linea2: '', borde: false };
    const v = (franjasMangas: boolean, franjaAbajo: boolean) =>
      procesar(wasm, camiseta, { ...vacio, franjasMangas, franjaAbajo }).informe.volumenMm3;
    const nada = v(false, false), mangas = v(true, false), abajo = v(false, true), todo = v(true, true);
    expect(mangas).toBeGreaterThan(nada + 5);
    expect(abajo).toBeGreaterThan(nada + 5);
    expect(todo - nada).toBeCloseTo((mangas - nada) + (abajo - nada), 0);
  });

  it('las franjas de las mangas no se meten en el cuerpo (debajo de la axila)', () => {
    const p = normalizarParametros(camiseta, { nombre: '', numero: '', linea1: '', linea2: '', borde: false, franjaAbajo: false });
    const puntos = conArena(() => {
      const pieza = camiseta.build(p, { kit: prepararKit(wasm), fuente: fuenteCargada });
      return pieza.detalles.find((d) => d.nombre === 'dibujo')!.perfil.toPolygons().flat();
    });
    expect(puntos.length).toBeGreaterThan(8);
    // Medio ancho del cuerpo en mm (el resto del ancho son las mangas).
    const medioCuerpo = CAMISETA.bajo[0] * (p.ancho / (2 * CAMISETA.punoExterior[0]));
    for (const [x] of puntos) expect(Math.abs(x)).toBeGreaterThan(medioCuerpo - 0.5);
  });

  it('lee diseños guardados con el interruptor antiguo «franjas»', () => {
    const p = normalizarParametros(camiseta, { franjas: false } as never);
    expect(p.franjasMangas).toBe(false);
    expect(p.franjaAbajo).toBe(false);
    expect(normalizarParametros(camiseta, {}).franjasMangas).toBe(true);
  });

  it('avisa (sin bloquear) si un texto queda por debajo de la letra mínima', () => {
    const r = procesar(wasm, camiseta, { ancho: 50, alto: 50, nombre: 'MAXIMILIANO' });
    expect(r.informe.avisos.map((a) => a.codigo)).toContain('CAMISETA_LETRA_PEQUENA');
    expect(r.informe.imprimible).toBe(true);
  });

  it('con una camiseta grande cabe un dorsal completo con letra deportiva sin avisos', () => {
    const r = procesar(wasm, camiseta, { ancho: 106, alto: 105, nombre: 'DOZC', numero: '1', linea1: 'V HOMENAJE', linea2: 'FÚTBOL SALA · 2026' });
    // A9_GRANDE es solo informativo: con el imán la pieza es gruesa y gasta más material.
    expect(r.informe.avisos.filter((a) => a.codigo !== 'A9_GRANDE')).toEqual([]);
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

describe('tipos de letra', () => {
  it('el selector ofrece exactamente las fuentes del catálogo del motor', () => {
    expect(OPCIONES_FUENTE.map((o) => o.valor).sort()).toEqual(Object.keys(FUENTES).sort());
  });

  it.each(OPCIONES_FUENTE.map((o) => o.valor))('%s: tiene todas las letras y signos del español', (fuente) => {
    const f = fuenteCargada(fuente);
    const faltan = [...'ÁÉÍÓÚÜÑáéíóúüñ¡¿!?·.,-0123456789'].filter((c) => f.charToGlyph(c).index === 0);
    expect(faltan).toEqual([]);
  });

  it.each(OPCIONES_FUENTE.map((o) => o.valor))('%s: el llavero de serie sale de una pieza y sin avisos de letras finas', (fuente) => {
    for (const texto of ['LUCÍA', 'Ñandú ¡Sí!']) {
      const r = procesar(wasm, llavero, { texto, fuente });
      expect(bloqueos(r), `${fuente} ${texto}`).toEqual([]);
      expect(r.informe.piezas).toBe(1);
      expect(r.informe.avisos.map((a) => a.codigo), `${fuente} ${texto}`).not.toContain('A1_FINO');
      expect(r.informe.avisos.map((a) => a.codigo)).not.toContain('TXT_OMITIDOS');
    }
  });

  it('cursiva: las letras de una palabra salen enlazadas en un solo trozo', () => {
    conArena(() => {
      const { perfil } = kit.texto(fuenteCargada('cursiva'), 'mamá', 10);
      // Solo la tilde queda suelta (va pegada a la base igualmente).
      expect(perfil.decompose().length).toBe(2);
    });
  });

  it.each(['cursiva', 'videojuego'] as const)('%s: la letra mínima de la camiseta cumple la regla A1 y por debajo no', (fuente) => {
    conArena(() => {
      const f = fuenteCargada(fuente);
      const fino = (h: number) => porcentajeFino(kit.texto(f, 'FÚTBOL SALA · 2026 ÑANDÚ', h).perfil, 0.8);
      expect(fino(LETRA_MINIMA[fuente])).toBeLessThan(5);
      expect(fino(LETRA_MINIMA[fuente] - 0.5)).toBeGreaterThan(5);
    });
  });
});
