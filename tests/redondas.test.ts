// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Medallas y fichas: medidas reales, huecos pasantes, dos caras y texto en curva. */
import { beforeAll, describe, expect, it } from 'vitest';
import type { ManifoldToplevel } from 'manifold-3d';
import { ADORNOS, CONTORNOS, ORILLAS } from '../src/motor/formas';
import { fuenteCargada, FUENTES, type FuenteId } from '../src/motor/fuentes';
import type { Kit } from '../src/motor/kit';
import { siluetaMedalla } from '../src/motor/medallas';
import { conArena } from '../src/motor/memoria';
import { procesar } from '../src/motor/procesar';
import { CARRO, ficha } from '../src/plantillas/ficha';
import { HOLGURA_CINTA, medalla, presillaMedalla } from '../src/plantillas/medalla';
import { FONDO_REVES } from '../src/plantillas/redondas';
import { aplicarCambio, normalizarParametros } from '../src/plantillas/tipos';
import { porcentajeFino } from '../src/validacion/inspeccionar';
import { entorno } from './entorno';

let wasm: ManifoldToplevel;
let kit: Kit;
beforeAll(async () => { ({ wasm, kit } = await entorno()); });
const codigos = (r: ReturnType<typeof procesar>) => r.informe.avisos.map((a) => a.codigo);
const bloqueos = (r: ReturnType<typeof procesar>) => r.informe.avisos.filter((a) => a.gravedad === 'bloqueo');

describe('siluetas', () => {
  it.each(CONTORNOS)('%s: mide lo pedido y la cara redonda cabe entera', (id) => {
    for (const d of [25, 40, 70, 100]) {
      conArena(() => {
        const s = siluetaMedalla(kit, id, d);
        const t = kit.tamano(s.perfil);
        expect(Math.max(t.ancho, t.alto), `${id} ${d}`).toBeGreaterThan(d * 0.98);
        expect(Math.max(t.ancho, t.alto), `${id} ${d}`).toBeLessThan(d * 1.005);
        const fuera = kit.circulo(s.radioCara, 0, s.cy).subtract(s.perfil);
        expect(fuera.isEmpty() ? 0 : fuera.area(), `${id} ${d}`).toBeLessThan(0.02 * d);
      });
    }
  });
});

describe('texto en curva', () => {
  it('va arriba o abajo, a la altura pedida, y encoge si no cabe en el ángulo', () => {
    conArena(() => {
      const f = fuenteCargada('redonda');
      const arriba = kit.textoArco(f, 'HOLA', 5, 30, 'arriba', 180);
      const abajo = kit.textoArco(f, 'HOLA', 5, 30, 'abajo', 180);
      expect(arriba.altura).toBeCloseTo(5, 6);
      expect(arriba.perfil.bounds().min[1]).toBeGreaterThan(20);
      expect(abajo.perfil.bounds().max[1]).toBeLessThan(-20);
      // Está centrado: tanto a la izquierda como a la derecha (las letras no son simétricas: ± 1 mm).
      const b = arriba.perfil.bounds();
      expect(Math.abs(b.min[0] + b.max[0])).toBeLessThan(1);
      const largo = kit.textoArco(f, 'CAMPEONATO DE CANARIAS', 6, 30, 'arriba', 120);
      expect(largo.altura).toBeLessThan(6);
      expect(largo.grados).toBeLessThanOrEqual(120.01);
    });
  });

  it('se lee de izquierda a derecha en los dos sitios (la «L» lleva su palo a la izquierda)', () => {
    conArena(() => {
      const f = fuenteCargada('clara');
      for (const lugar of ['arriba', 'abajo'] as const) {
        const p = kit.textoArco(f, 'L.....', 6, 40, lugar, 180).perfil;
        const izq = p.intersect(kit.CS.square([60, 200]).translate([-60, -100]));
        expect(izq.area(), lugar).toBeGreaterThan(p.area() * 0.6);
      }
    });
  });

  it('omite lo que no se puede fabricar y no falla sin letras', () => {
    conArena(() => {
      const f = fuenteCargada('redonda');
      expect(kit.textoArco(f, '😀', 5, 30, 'arriba', 90).perfil.isEmpty()).toBe(true);
      expect(kit.textoArco(f, 'A😀', 5, 30, 'arriba', 90).omitidos).toEqual(['😀']);
      expect(kit.textoArco(f, '  ', 5, 30, 'arriba', 90).perfil.isEmpty()).toBe(true);
    });
  });
});

describe('medalla', () => {
  it('la de partida se imprime sin avisos, con una ranura pasante para la cinta', () => {
    const r = procesar(wasm, medalla, {});
    expect(r.informe.avisos).toEqual([]);
    expect(r.informe.piezas).toBe(1);
    expect(r.informe.agujeros).toBe(1);
    expect(r.informe.dimensiones.x).toBeCloseTo(70, 1);
    expect(r.informe.dimensiones.z).toBeCloseTo(4.2, 2);
  });

  it.each(CONTORNOS.filter((c) => c !== 'estriado'))('contorno %s: todas las formas de colgar, bordes y adornos', (contorno) => {
    for (const colgar of ['cinta', 'cordon', 'nada'] as const) {
      for (const [i, orilla] of ORILLAS.entries()) {
        const r = procesar(wasm, medalla, { contorno, colgar, orilla, adorno: ADORNOS[i % ADORNOS.length], acabado: i % 2 ? 'grabado' : 'relieve', alturaRelieve: 1, reves: 'ANA' });
        const id = `${contorno}/${colgar}/${orilla}`;
        expect(bloqueos(r), id).toEqual([]);
        expect(r.informe.piezas, id).toBe(1);
        expect(r.informe.agujeros, id).toBe(colgar === 'nada' ? 0 : 1);
      }
    }
  });

  it('la cinta cabe con holgura y queda material de sobra alrededor de la ranura', () => {
    for (const contorno of ['circulo', 'escudo', 'sol'] as const) {
      for (const cinta of ['10', '15', '20', '25'] as const) {
        conArena(() => {
          const s = siluetaMedalla(kit, contorno, 50); // la más pequeña: el caso peor
          const pr = presillaMedalla(kit, { colgar: 'cinta', cinta }, s)!;
          expect(kit.tamano(pr.hueco).ancho).toBeCloseTo(Number(cinta) + HOLGURA_CINTA, 3);
          const cuerpo = kit.CS.union([s.perfil, pr.perfil]);
          const falta = pr.hueco.offset(3, 'Round').subtract(cuerpo);
          expect(falta.isEmpty() ? 0 : falta.area(), `${contorno}/${cinta}`).toBeLessThan(0.05);
          expect(pr.hueco.intersect(s.perfil).isEmpty()).toBe(true); // no muerde la medalla
        });
      }
    }
  });

  it.each(Object.keys(FUENTES) as FuenteId[])('letra %s: las letras en curva no bajan de su mínimo imprimible', (fuente) => {
    const p = aplicarCambio(medalla, medalla.valoresIniciales, 'fuente', fuente);
    const r = procesar(wasm, medalla, p);
    expect(bloqueos(r)).toEqual([]);
    expect(codigos(r)).not.toContain('ARCO_PEQUENO');
  });

  it('avisa si el texto en curva es demasiado largo', () => {
    expect(codigos(procesar(wasm, medalla, { diametro: 50, texto: 'WWWWWWWWWWWWWWWWWWWW' }))).toContain('ARCO_PEQUENO');
  });

  it('el laurel y las estrellas no tienen trazos demasiado finos, tampoco en la más pequeña', () => {
    for (const diametro of [50, 70, 100]) {
      for (const adorno of ['laurel', 'estrellas'] as const) {
        const detalle = procesar(wasm, medalla, { diametro, adorno }).informe.avisos.find((a) => a.codigo === 'A1_FINO' && a.detalle?.includes('dibujo'));
        expect(detalle, `${diametro}/${adorno}`).toBeUndefined();
      }
    }
  });

  it('por detrás el texto va reflejado y hundido, y queda alma suficiente', () => {
    const liso = procesar(wasm, medalla, {});
    const con = procesar(wasm, medalla, { reves: 'LUCÍA' });
    expect(con.informe.volumenMm3).toBeLessThan(liso.informe.volumenMm3 - 10);
    expect(con.informe.dimensiones).toEqual(liso.informe.dimensiones);
    const p = normalizarParametros(medalla, { reves: 'A', acabado: 'grabado', alturaRelieve: 1.6, grosor: 1 });
    expect(p.grosor - p.alturaRelieve - FONDO_REVES).toBeGreaterThanOrEqual(1.2 - 1e-9);
    // La «L» tiene el palo a la izquierda: reflejada, el material que falta está a la derecha (x > 0).
    conArena(() => {
      const base = kit.extruir(kit.circulo(20), 3);
      const L = kit.texto(fuenteCargada('clara'), 'L', 15).perfil;
      const corte = kit.circulo(20).subtract(kit.grabadoInferior(base, L, 0.6).slice(0.3));
      const derecha = corte.intersect(kit.CS.square([50, 100]).translate([0, -50])).area();
      expect(derecha).toBeGreaterThan(corte.area() * 0.55);
    });
  });

  it('a dos colores se puede imprimir cambiando el filamento, también con texto por detrás', () => {
    const r = procesar(wasm, medalla, { reves: 'LUCÍA' }, undefined, { dosColores: true });
    expect(r.informe.dosColores?.alturaCambio).toBeCloseTo(3, 2);
  });

  it('regenera en menos de 700 ms (Node)', () => {
    procesar(wasm, medalla, {});
    expect(procesar(wasm, medalla, { texto: 'VELOCIDAD' }).milisegundos).toBeLessThan(700);
  });
});

describe('ficha', () => {
  it('la de partida se imprime sin avisos', () => {
    const r = procesar(wasm, ficha, {});
    expect(r.informe.avisos).toEqual([]);
    expect(r.informe.agujeros).toBe(0);
    expect(r.informe.dimensiones.z).toBeCloseTo(3.8, 2);
  });

  it('la del carro tiene el tamaño de 1 € o algo menos, es plana y siempre redonda', () => {
    for (const contorno of ['circulo', 'estriado', 'engranaje'] as const) {
      const r = procesar(wasm, ficha, { uso: 'carro', contorno, texto: 'ANA', reves: '5º B', acabado: 'relieve', grosor: 6, diametro: 60 });
      expect(bloqueos(r)).toEqual([]);
      expect(r.informe.dimensiones.x).toBeGreaterThan(22.7);
      expect(r.informe.dimensiones.x).toBeLessThanOrEqual(23.25);
      expect(r.informe.dimensiones.z).toBeCloseTo(CARRO.grosor, 3); // nada sobresale: no se atasca
      expect(r.informe.dimensiones.z).toBeLessThanOrEqual(2.33);
      expect(codigos(r)).toContain('CARRO_PROBAR');
      expect(codigos(r).includes('CARRO_REDONDA')).toBe(contorno === 'engranaje');
    }
    expect(CARRO.grosor - CARRO.profundidad - FONDO_REVES).toBeGreaterThanOrEqual(1.2 - 1e-9);
  });

  it('al volver de carro a juego se recuperan el tamaño y el relieve', () => {
    const carro = aplicarCambio(ficha, ficha.valoresIniciales, 'uso', 'carro');
    expect(aplicarCambio(ficha, carro, 'uso', 'juego')).toEqual(ficha.valoresIniciales);
  });
});

describe('dibujos nuevos', () => {
  it.each(['copa', 'corona', 'robot'] as const)('%s: una pieza y sin trazos finos desde 10 mm', (icono) => {
    conArena(() => {
      const p = kit.icono(icono, 10);
      expect(p.decompose()).toHaveLength(1);
      expect(porcentajeFino(p, 0.8)).toBeLessThan(5);
    });
  });
});
