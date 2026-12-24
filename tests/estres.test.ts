// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Prueba de estrés: simula alumnos que tocan los controles al azar (valores extremos, textos raros,
 * emojis, acentos) y comprueba que el motor nunca falla, nunca pierde memoria WASM y que todo lo que
 * marca como «listo para imprimir» es un sólido cerrado, con las piezas justas (una, salvo que el diseño
 * se monte después) y dentro de la cama.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import type { ManifoldToplevel } from 'manifold-3d';
import { procesar } from '../src/motor/procesar';
import type { Malla } from '../src/motor/tipos';
import { tamanoArenaActual } from '../src/motor/memoria';
import { CONFIG_POR_DEFECTO } from '../src/validacion/config';
import { PLANTILLAS } from '../src/plantillas/registro';
import { aplicarCambio, normalizarParametros, type Campo, type Plantilla } from '../src/plantillas/tipos';
import { EJEMPLOS } from '../src/plantillas/dibujo/ejemplos';
import { entorno } from './entorno';

let wasm: ManifoldToplevel;
beforeAll(async () => { ({ wasm } = await entorno()); });

// Generador pseudoaleatorio con semilla: los fallos se pueden reproducir.
function azar(semilla: number) {
  let s = semilla >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 2 ** 32);
}

const TEXTOS = ['', ' ', 'A', 'Ñandú', 'ÁÉÍÓÚ üç', 'LUCÍA 5ºB', 'mmmmmmmmmmmmmmmm', 'iiiiiiii', '¿¡?!', '😀 Ana', '123', 'a\nb', '\t', 'Ŵ€ß', 'O.O', '"<b>"'];

type P = Record<string, unknown>;

function valorAlAzar(c: Campo<P>, r: () => number, rango?: { min: number; max: number }): unknown {
  switch (c.tipo) {
    case 'opcion': return c.opciones[Math.floor(r() * c.opciones.length)].valor;
    case 'interruptor': return r() < 0.5;
    case 'texto': return TEXTOS[Math.floor(r() * TEXTOS.length)].slice(0, c.maxLongitud + 4);
    case 'figura': {
      const codigos = ['', 'pf3dfig1:roto', ...Object.values(EJEMPLOS).map((e) => e.codigo)];
      return codigos[Math.floor(r() * codigos.length)];
    }
    case 'zonas': return Array.from({ length: 1 + Math.floor(r() * 7) }, () => '01234x9'[Math.floor(r() * 7)]).join('');
    case 'numero': {
      const x = r();
      if (x < 0.1) return Number.NaN;
      if (x < 0.2) return -1000;
      if (x < 0.3) return 1e6;
      if (!rango) return r() * 100;
      return x < 0.5 ? (x < 0.4 ? rango.min : rango.max) : rango.min + r() * (rango.max - rango.min);
    }
  }
}

/** El dibujo con volumen tarda más en cada vuelta y tiene menos controles. */
const vueltas = (id: string) => (id === 'dibujo' ? 60 : 150);

/** Comprobación independiente del motor: cada arista orientada aparece una vez y su inversa también. */
function cerradaYOrientada(m: Malla): boolean {
  const aristas = new Map<string, number>();
  const ix = m.indices;
  for (let t = 0; t < ix.length; t += 3) {
    for (let k = 0; k < 3; k++) {
      const a = ix[t + k], b = ix[t + ((k + 1) % 3)];
      if (a === b) return false;
      const clave = `${a}>${b}`;
      aristas.set(clave, (aristas.get(clave) ?? 0) + 1);
    }
  }
  for (const [clave, n] of aristas) {
    const [a, b] = clave.split('>');
    if (n !== 1 || aristas.get(`${b}>${a}`) !== 1) return false;
  }
  return true;
}

describe.each(Object.keys(PLANTILLAS))('estrés: %s', (id) => {
  const VUELTAS = vueltas(id);
  it(`aguanta ${VUELTAS} diseños al azar sin fallos ni fugas`, () => {
    const pl = PLANTILLAS[id] as Plantilla<P>;
    const r = azar(id.length * 7919);
    const colores = azar(id.length * 104729);
    let p = normalizarParametros(pl, {});
    let peor = 0;
    let imprimibles = 0;
    const cama = CONFIG_POR_DEFECTO;
    for (let i = 0; i < VUELTAS; i++) {
      // Cada vuelta cambia entre 1 y 4 controles, como un alumno que prueba cosas.
      for (let j = 0, n = 1 + Math.floor(r() * 4); j < n; j++) {
        const c = pl.campos[Math.floor(r() * pl.campos.length)] as Campo<P>;
        const rango = (pl.rangos(p) as Record<string, { min: number; max: number } | undefined>)[c.clave];
        p = aplicarCambio(pl, p, c.clave, valorAlAzar(c, r, rango));
      }
      let res: ReturnType<typeof procesar<P>>;
      try {
        // La mitad de las vueltas, a dos colores (con otro generador para no cambiar la secuencia).
        res = procesar(wasm, pl, p, undefined, { dosColores: colores() < 0.5 });
      } catch (e) {
        throw new Error(`Falla con ${JSON.stringify(p)}: ${e instanceof Error ? e.message : e}`);
      }
      expect(tamanoArenaActual()).toBe(0);
      peor = Math.max(peor, res.milisegundos);
      for (const v of Object.values(res.parametros)) if (typeof v === 'number') expect(Number.isFinite(v)).toBe(true);
      const inf = res.informe;
      if (inf.imprimible) {
        imprimibles++;
        expect(inf.piezas, JSON.stringify(p)).toBe(res.montaje?.length ?? 1);
        expect(inf.volumenMm3).toBeGreaterThan(0);
        expect(cerradaYOrientada(res.malla), JSON.stringify(p)).toBe(true);
        expect(res.malla.posiciones.every(Number.isFinite)).toBe(true);
        if (res.partes) {
          expect(cerradaYOrientada(res.partes.base), JSON.stringify(p)).toBe(true);
          expect(cerradaYOrientada(res.partes.detalle), JSON.stringify(p)).toBe(true);
        }
        expect(inf.dimensiones.x).toBeLessThanOrEqual(cama.cama.x);
        expect(inf.dimensiones.y).toBeLessThanOrEqual(cama.cama.y);
      } else {
        // Si no se puede imprimir, el alumno siempre recibe una explicación.
        expect(inf.avisos.some((a) => a.gravedad === 'bloqueo'), JSON.stringify(p)).toBe(true);
      }
    }
    console.info(`${id}: ${imprimibles}/${VUELTAS} imprimibles, peor tiempo ${peor} ms`);
    expect(imprimibles).toBeGreaterThan(VUELTAS / 3);
  }, 180_000);
});
