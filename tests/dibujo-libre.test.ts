// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Dibujo colocado a mano («Donde yo quiera») en llavero, imán y placa. */
import { beforeAll, describe, expect, it } from 'vitest';
import type { ManifoldToplevel } from 'manifold-3d';
import { procesar } from '../src/motor/procesar';
import { FORMAS, ICONOS } from '../src/motor/kit';
import { contadores, tamanoArenaActual } from '../src/motor/memoria';
import { posicionAutomatica, zonaUtil } from '../src/plantillas/comun';
import { iman } from '../src/plantillas/iman';
import { llavero, type ParamsLlavero } from '../src/plantillas/llavero';
import { placa } from '../src/plantillas/placa';
import { PLANTILLAS } from '../src/plantillas/registro';
import { aplicarCambio, normalizarParametros, type Plantilla } from '../src/plantillas/tipos';
import { entorno } from './entorno';

let wasm: ManifoldToplevel;
beforeAll(async () => { ({ wasm } = await entorno()); });

type R = ReturnType<typeof procesar>;
const codigos = (r: R) => r.informe.avisos.map((a) => a.codigo);
const bloqueos = (r: R) => r.informe.avisos.filter((a) => a.gravedad === 'bloqueo');
const libre = (extra: Partial<ParamsLlavero>) => ({ icono: 'estrella' as const, posicionIcono: 'libre' as const, ...extra });

describe('dibujo donde yo quiera', () => {
  it('el dibujo va al sitio pedido y la pieza sigue siendo imprimible', () => {
    const r = procesar(wasm, llavero, libre({ iconoX: 18, iconoY: 4, tamanoIcono: 8 }));
    expect(bloqueos(r)).toEqual([]);
    expect(r.informe.piezas).toBe(1);
    expect(r.plano?.movil?.ancla).toEqual([18, 4]);
    // La caja del dibujo mide lo pedido y está centrada donde se pidió.
    const pts = r.plano!.movil!.perfil.flat();
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    expect((Math.min(...xs) + Math.max(...xs)) / 2).toBeCloseTo(18, 0);
    expect((Math.min(...ys) + Math.max(...ys)) / 2).toBeCloseTo(4, 0);
    expect(Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys))).toBeCloseTo(8, 0);
  });

  it('cambia la geometría real (no solo la vista): mover el dibujo cambia la malla', () => {
    const a = procesar(wasm, llavero, libre({ texto: '', iconoX: -15, iconoY: 0 }));
    const b = procesar(wasm, llavero, libre({ texto: '', iconoX: 15, iconoY: 0 }));
    const minX = (r: R) => { let m = Infinity; const p = r.malla.posiciones; for (let i = 0; i < p.length; i += 3) if (p[i + 2] > 3.01) m = Math.min(m, p[i]); return m; };
    expect(minX(b) - minX(a)).toBeCloseTo(30, 0);
    expect(a.informe.volumenMm3).toBeCloseTo(b.informe.volumenMm3, 0);
  });

  it.each(FORMAS)('forma %s: en cualquier sitio del tablero no quedan partes sueltas ni bloqueos', (forma) => {
    for (const acabado of ['relieve', 'grabado'] as const) {
      const base = normalizarParametros(llavero, { forma, acabado, icono: 'flor', posicionIcono: 'libre', tamanoIcono: 12 });
      const rx = llavero.rangos(base).iconoX!, ry = llavero.rangos(base).iconoY!;
      for (const fx of [0, 0.5, 1]) for (const fy of [0, 0.5, 1]) {
        const iconoX = rx.min + fx * (rx.max - rx.min), iconoY = ry.min + fy * (ry.max - ry.min);
        const r = procesar(wasm, llavero, { ...base, iconoX, iconoY });
        expect(bloqueos(r), `${forma}/${acabado} (${iconoX}, ${iconoY})`).toEqual([]);
        expect(r.informe.piezas).toBe(1);
        expect(r.informe.agujeros).toBe(1); // el agujero de la anilla sigue siendo pasante
      }
    }
  });

  // «imagen» necesita una imagen subida: se prueba en imagen.test.ts.
  it.each(ICONOS.filter((i) => i !== 'ninguno' && i !== 'imagen'))('icono %s colocado a mano en las tres plantillas', (icono) => {
    for (const pl of [llavero, iman, placa] as Plantilla<object>[]) {
      const r = procesar(wasm, pl, { icono, posicionIcono: 'libre' });
      expect(bloqueos(r), `${pl.id}/${icono}`).toEqual([]);
      expect(r.plano?.movil).toBeDefined();
    }
  });

  it('avisa si el dibujo se sale del borde y lo recorta', () => {
    // Base en círculo: en la esquina de su caja el dibujo se sale de la forma.
    const p = normalizarParametros(llavero, libre({ forma: 'circulo', ancho: 40, alto: 40, texto: '', tamanoIcono: 14 }));
    const r = procesar(wasm, llavero, { ...p, iconoX: llavero.rangos(p).iconoX!.max, iconoY: llavero.rangos(p).iconoY!.max });
    expect(codigos(r)).toContain('DIB_RECORTADO');
    expect(r.informe.imprimible).toBe(true);
  });

  it('avisa si el dibujo tapa las letras, y no si está en un hueco libre', () => {
    expect(codigos(procesar(wasm, llavero, libre({ iconoX: 0, iconoY: 0, tamanoIcono: 10 })))).toContain('DIB_TAPA_TEXTO');
    const lejos = procesar(wasm, llavero, libre({ texto: 'LU', iconoX: 20, iconoY: 0, tamanoIcono: 10 }));
    expect(codigos(lejos).filter((c) => c.startsWith('DIB_'))).toEqual([]);
  });

  it('avisa si el dibujo pisa la zona de la anilla y no la tapa', () => {
    const p = normalizarParametros(llavero, libre({ texto: '', tamanoIcono: 10 }));
    const r = procesar(wasm, llavero, { ...p, iconoX: llavero.rangos(p).iconoX!.min });
    expect(codigos(r)).toContain('DIB_AGUJERO');
    expect(r.informe.agujeros).toBe(1);
  });

  it('placa con tornillos: el dibujo no tapa los agujeros', () => {
    const p = normalizarParametros(placa, { fijacion: 'tornillos', icono: 'balon', posicionIcono: 'libre', tamanoIcono: 16, iconoY: 0 });
    const x = placa.rangos(p).iconoX!.max;
    const r = procesar(wasm, placa, { ...p, iconoX: x });
    expect(codigos(r)).toContain('DIB_AGUJERO');
    expect(r.informe.agujeros).toBe(2);
    expect(bloqueos(r)).toEqual([]);
  });

  it('los valores imposibles se corrigen: el centro no sale de la pieza y el tamaño tiene mínimo', () => {
    const p = normalizarParametros(llavero, libre({ iconoX: 999, iconoY: -999, tamanoIcono: 1 }));
    expect(p.tamanoIcono).toBe(6);
    expect(p.iconoX).toBe((60 - 6) / 2);
    expect(p.iconoY).toBe(-(22 - 6) / 2);
  });

  it('al elegir «Donde yo quiera» el dibujo empieza donde estaba (sin saltos)', () => {
    for (const posicionIcono of ['izquierda', 'derecha', 'arriba'] as const) {
      const antes = normalizarParametros(llavero, { icono: 'luna', posicionIcono, alto: 30 });
      const automatico = procesar(wasm, llavero, antes).plano!.movil!.ancla;
      const despues = aplicarCambio(llavero, antes, 'posicionIcono', 'libre');
      expect(despues.iconoX).toBeCloseTo(automatico[0], 0);
      expect(despues.iconoY).toBeCloseTo(automatico[1], 0);
      const a = posicionAutomatica(zonaUtil(antes.forma, antes.ancho, antes.alto), posicionIcono, true);
      expect(despues.tamanoIcono).toBe(Math.floor(a.tamano));
    }
  });

  it('al pasar a mano, el nombre no crece de golpe (conserva el tamaño real que tenía)', () => {
    const antes = normalizarParametros(llavero, { icono: 'luna', posicionIcono: 'izquierda' });
    const r = procesar(wasm, llavero, antes);
    const real = r.efectivos!.alturaLetra;
    expect(real).toBeLessThan(antes.alturaLetra); // «LUCÍA» se había reducido para dejar sitio al dibujo
    const despues = aplicarCambio(llavero, antes, 'posicionIcono', 'libre', r.efectivos);
    expect(despues.alturaLetra).toBe(Math.floor(real * 2) / 2);
    expect(codigos(procesar(wasm, llavero, despues))).not.toContain('TXT_REDUCIDO');
    // Sin datos del motor (p. ej. al abrir un archivo) no se toca el tamaño pedido.
    expect(aplicarCambio(llavero, antes, 'posicionIcono', 'libre').alturaLetra).toBe(antes.alturaLetra);
  });

  it('al pasar a mano, el dibujo se pone al lado del nombre sin taparlo (si hay sitio)', () => {
    const casos = [
      [llavero, { icono: 'estrella', posicionIcono: 'izquierda' }],
      [llavero, { icono: 'luna', posicionIcono: 'derecha', texto: 'ANA' }],
      [placa, { icono: 'corazon', posicionIcono: 'izquierda' }],
      [placa, { icono: 'flor', posicionIcono: 'derecha', fijacion: 'tornillos' }],
      [iman, { icono: 'estrella', posicionIcono: 'arriba', texto: 'SOL' }],
      [iman, { icono: 'rayo', posicionIcono: 'izquierda' }],
    ];
    for (const [pl, extra] of casos as unknown as [Plantilla<Record<string, unknown>>, Record<string, unknown>][]) {
      const antes = normalizarParametros(pl, extra);
      const r = procesar(wasm, pl, antes);
      const despues = aplicarCambio(pl, antes, 'posicionIcono', 'libre', r.efectivos);
      const r2 = procesar(wasm, pl, despues);
      expect(codigos(r2).filter((c) => c.startsWith('DIB_')), `${pl.id} ${JSON.stringify(extra)}`).toEqual([]);
      expect(bloqueos(r2)).toEqual([]);
    }
  });

  it('si cambian las medidas, el dibujo libre se mueve con ellas', () => {
    const p = normalizarParametros(llavero, libre({ iconoX: 20, iconoY: 4 }));
    const q = aplicarCambio(llavero, p, 'ancho', 90);
    expect(q.iconoX).toBeCloseTo(30, 1);
    expect(q.iconoY).toBe(4);
  });

  it('los diseños guardados antes de esta opción se abren igual', () => {
    const viejo = { forma: 'rectangulo', texto: 'ANA', icono: 'rayo', posicionIcono: 'derecha' };
    // Solo las plantillas que tienen dibujo (la camiseta no lleva).
    for (const pl of Object.values(PLANTILLAS).filter((x) => 'iconoX' in x.valoresIniciales)) {
      const p = normalizarParametros(pl, viejo as never) as Record<string, unknown>;
      expect(typeof p.iconoX).toBe('number');
      expect(bloqueos(procesar(wasm, pl, p))).toEqual([]);
    }
  });

  it('sin dibujo no hay nada que mover', () => {
    expect(procesar(wasm, llavero, { icono: 'ninguno', posicionIcono: 'libre' }).plano?.movil).toBeUndefined();
  });

  it('arrastrar (muchas reconstrucciones seguidas) no deja memoria WASM reservada', () => {
    const antes = { ...contadores };
    for (let i = 0; i < 40; i++) procesar(wasm, llavero, libre({ iconoX: -25 + i, iconoY: (i % 9) - 4 }));
    expect(contadores.liberados - antes.liberados).toBe(contadores.registrados - antes.registrados);
    expect(tamanoArenaActual()).toBe(0);
  });
});
