// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Muñecos: cada pieza sale de una vez, sin soportes y con sus dos colores; y todas tienen su foto. */
import { existsSync } from 'node:fs';
import { beforeAll, describe, expect, it } from 'vitest';
import type { ManifoldToplevel } from 'manifold-3d';
import { MUESTRAS } from '../herramientas/catalogo-muestras';
import { fuenteCargada } from '../src/motor/fuentes';
import type { Kit } from '../src/motor/kit';
import { conArena } from '../src/motor/memoria';
import {
  BOCAS, BRAZOS, CABEZAS, CUERPOS, ESPALDAS, GORROS, NARICES, OJOS, OREJAS, PECHOS, PEINADOS, PERSONAJES, SUELOS, type PiezasMuneco,
} from '../src/motor/munecos/catalogo';
import { procesar } from '../src/motor/procesar';
import { contarRoces } from '../src/motor/roces';
import { muneco, type ParamsMuneco } from '../src/plantillas/muneco';
import { PLANTILLAS } from '../src/plantillas/registro';
import { aplicarCambio, normalizarParametros, OPCIONES_ICONO, sorprender } from '../src/plantillas/tipos';
import { entorno, zonasSinApoyo } from './entorno';

let wasm: ManifoldToplevel;
let kit: Kit;
beforeAll(async () => { ({ wasm, kit } = await entorno()); });

const PIEZAS: Record<keyof PiezasMuneco, readonly { valor: string }[]> = {
  cabeza: CABEZAS, orejas: OREJAS, ojos: OJOS, nariz: NARICES, boca: BOCAS, peinado: PEINADOS, gorro: GORROS,
  cuerpo: CUERPOS, brazos: BRAZOS, pecho: PECHOS, espalda: ESPALDAS,
};
const LISO: PiezasMuneco = { ...PERSONAJES[0].piezas, espalda: 'nada' };
const avisos = (p: Partial<ParamsMuneco>, dos = false) => {
  const r = procesar(wasm, muneco, p, undefined, { dosColores: dos });
  expect(r.informe.piezas).toBe(1);
  return r.informe.avisos.map((a) => a.codigo).filter((c) => c !== 'A9_GRANDE');
};
const sinApoyo = (p: Partial<ParamsMuneco>) => conArena(() =>
  zonasSinApoyo(muneco.build(normalizarParametros(muneco, p), { kit, fuente: fuenteCargada }).solido, 1.6));

/** Azar que se puede repetir. */
const azar = (semilla: number) => () => {
  semilla = (semilla * 1664525 + 1013904223) % 4294967296;
  return semilla / 4294967296;
};

describe('muñeco', () => {
  it.each(Object.keys(PIEZAS) as (keyof PiezasMuneco)[])('%s: todas las piezas salen de una vez y sin soportes', (clave) => {
    for (const { valor } of PIEZAS[clave]) {
      const p = { ...LISO, [clave]: valor } as Partial<ParamsMuneco>;
      expect(avisos(p, true), `${clave} ${valor}`).toEqual([]);
      expect(sinApoyo(p), `${clave} ${valor}`).toEqual([]);
    }
  });

  it.each(PERSONAJES.map((x) => x.valor))('%s: se imprime en todos los tamaños, con peana, aro y cartel', (personaje) => {
    const base = aplicarCambio(muneco, muneco.valoresIniciales, 'personaje', personaje);
    for (const cambios of [{ altura: 50 }, { altura: 110, suelo: 'cuadrada', texto: 'LUNA', anilla: true }, { altura: 80, suelo: 'redonda', texto: 'LEO', objeto: 'cartel' }] as Partial<ParamsMuneco>[]) {
      const p = { ...base, ...cambios };
      // En el tamaño más pequeño, algún dibujo puede avisar de que es fino; nunca impide imprimir.
      expect(avisos(p).filter((c) => p.altura > 50 || c !== 'A1_FINO'), JSON.stringify(cambios)).toEqual([]);
      expect(sinApoyo(p), JSON.stringify(cambios)).toEqual([]);
    }
  });

  it.each([['normal', 50], ['normal', 110], ['barriga', 110], ['fantasma', 80]] as const)('cualquier dibujo se puede llevar en las manos (cuerpo %s, %i mm)', (cuerpo, altura) => {
    for (const { valor: icono } of OPCIONES_ICONO) {
      if (icono === 'imagen' || icono === 'ninguno') continue;
      const p = { ...LISO, brazos: 'sujeta', objeto: 'dibujo', cuerpo, altura, icono } as Partial<ParamsMuneco>;
      expect(avisos(p).filter((c) => c !== 'A1_FINO'), icono).toEqual([]);
      expect(sinApoyo(p), icono).toEqual([]);
    }
  }, 120_000);

  it.each(PERSONAJES.map((x) => x.valor))('%s: a dos colores, ninguna parte se roza a sí misma', (valor) => {
    const p = aplicarCambio(muneco, muneco.valoresIniciales, 'personaje', valor);
    const r = procesar(wasm, muneco, p, undefined, { dosColores: true });
    for (const m of [r.malla, r.partes!.base, r.partes!.detalle]) expect(contarRoces(m)).toBe(0);
  });

  it('la altura elegida es la de la coronilla', () => {
    for (const altura of [50, 80, 110]) {
      const r = procesar(wasm, muneco, { ...LISO, peinado: 'ninguno', altura });
      expect(r.informe.dimensiones.z).toBeCloseTo(altura, 1);
    }
  });

  it('«¡Sorpréndeme!» siempre da un muñeco imprimible y respeta los textos y el tamaño', () => {
    const inicial = { ...muneco.valoresIniciales, texto: 'LEO', suelo: 'redonda' as const, altura: 65 };
    const vistos = new Set<string>();
    for (let i = 1; i <= 25; i++) {
      const p = sorprender(muneco, inicial, azar(i * 7919));
      expect({ texto: p.texto, suelo: p.suelo, altura: p.altura }).toEqual({ texto: 'LEO', suelo: 'redonda', altura: 65 });
      expect(p.icono).not.toBe('imagen');
      expect(avisos(p, true).filter((c) => c !== 'A1_FINO'), JSON.stringify(p)).toEqual([]);
      vistos.add(JSON.stringify(p));
    }
    expect(vistos.size).toBe(25);
  }, 90_000);

  it('elegir un personaje cambia las piezas, pero no el tamaño ni el nombre', () => {
    const p = aplicarCambio(muneco, { ...muneco.valoresIniciales, altura: 60, texto: 'NOA' }, 'personaje', 'robot');
    expect(p).toMatchObject({ cabeza: 'cuadrada', cuerpo: 'robot', altura: 60, texto: 'NOA' });
  });

  it('a dos colores, los detalles y la figura suman el muñeco entero', () => {
    const r = procesar(wasm, muneco, {}, undefined, { dosColores: true });
    const uno = procesar(wasm, muneco, {});
    expect(r.informe.dosColores).toBeTruthy();
    expect(r.informe.volumenMm3).toBeCloseTo(uno.informe.volumenMm3, 0);
  });

  it('con peana no se vuelca: el centro de masas queda bien dentro', () => {
    for (const { valor } of SUELOS) {
      if (valor === 'ninguna') continue;
      conArena(() => {
        const s = muneco.build(normalizarParametros(muneco, { ...LISO, gorro: 'mago', suelo: valor }), { kit, fuente: fuenteCargada }).solido;
        // Mitad de delante y de detrás, y de cada lado: ninguna pesa más del 60 %.
        const total = s.volume();
        for (const n of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]] as [number, number, number][]) {
          expect(s.trimByPlane(n, 0).volume() / total).toBeLessThan(0.6);
        }
      });
    }
  });

  it('cada tarjeta con foto tiene su archivo, y no sobra ninguna petición', () => {
    const pedidas = Object.values(PLANTILLAS).flatMap((pl) => pl.campos.flatMap((c) =>
      (c.tipo === 'opcion' && c.muestras ? c.opciones.map((o) => `${c.muestras}-${o.valor}`) : [])));
    expect(new Set(pedidas)).toEqual(new Set(MUESTRAS.map((m) => m.archivo)));
    for (const a of pedidas) expect(existsSync(new URL(`../src/app/muestras/${a}.webp`, import.meta.url)), a).toBe(true);
  });
});
