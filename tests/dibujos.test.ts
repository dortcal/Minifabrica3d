/** Catálogo de dibujos: ordenado por temas, sin repetidos y con todos imprimibles. */
import { beforeAll, describe, expect, it } from 'vitest';
import { contarRoces } from '../src/motor/roces';
import type { Kit } from '../src/motor/kit';
import { ICONOS, type Icono } from '../src/motor/formas';
import { conArena } from '../src/motor/memoria';
import { procesar } from '../src/motor/procesar';
import { PLANTILLAS } from '../src/plantillas/registro';
import { OPCIONES_ICONO } from '../src/plantillas/tipos';
import { porcentajeFino } from '../src/validacion/inspeccionar';
import { entorno } from './entorno';

let kit: Kit;
let wasm: Awaited<ReturnType<typeof entorno>>['wasm'];
beforeAll(async () => ({ kit, wasm } = await entorno()));

const DIBUJOS = OPCIONES_ICONO.map((o) => o.valor).filter((v) => v !== 'ninguno' && v !== 'imagen');

describe('catálogo de dibujos', () => {
  it('cada dibujo sale una sola vez, con su nombre y su tema', () => {
    expect(OPCIONES_ICONO.map((o) => o.valor).toSorted()).toEqual([...ICONOS].toSorted());
    expect(DIBUJOS).toHaveLength(143);
    expect(new Set(OPCIONES_ICONO.map((o) => o.etiqueta)).size).toBe(OPCIONES_ICONO.length);
    const temas = OPCIONES_ICONO.slice(2).map((o) => o.tema);
    expect(temas).not.toContain(undefined);
    // Los de un mismo tema van seguidos: si no, el título saldría dos veces.
    expect(temas.filter((t, i) => t !== temas[i - 1])).toHaveLength(new Set(temas).size);
  });

  it('no hay dos dibujos iguales ni casi iguales', () => {
    const parecidos = conArena(() => {
      const p = DIBUJOS.map((id) => { const c = kit.icono(id, 100); return { id, c, area: c.area() }; });
      const r: string[] = [];
      p.forEach((a, i) => p.slice(i + 1).forEach((b) => {
        if (Math.min(a.area, b.area) / Math.max(a.area, b.area) < 0.85) return;
        const comun = a.c.intersect(b.c).area();
        if (comun / (a.area + b.area - comun) > 0.85) r.push(`${a.id} y ${b.id}`);
      }));
      return r;
    });
    expect(parecidos).toEqual([]);
  }, 60_000);

  it('a 14 mm casi todo tiene grosor suficiente', () => {
    const finos = conArena(() => DIBUJOS.map((id) => [id, porcentajeFino(kit.icono(id, 14), 0.8)] as const)).filter(([, pct]) => pct > 5.6);
    expect(finos).toEqual([]);
  });

  it.each(['relieve', 'grabado'])('en una placa, en %s y a dos colores, todos dan una pieza limpia', (acabado) => {
    const mal: string[] = [];
    for (const icono of DIBUJOS as Icono[]) {
      const r = procesar(wasm, PLANTILLAS.placa, { icono, acabado, texto: 'SOL' }, undefined, { dosColores: true });
      const bloqueos = r.informe.avisos.filter((a) => a.gravedad === 'bloqueo').map((a) => a.codigo);
      const roces = [r.malla, r.partes!.base, r.partes!.detalle].map((m) => contarRoces(m));
      if (bloqueos.length || roces.some((n) => n > 0)) mal.push(`${icono}: ${bloqueos} roces ${roces}`);
    }
    expect(mal).toEqual([]);
  }, 120_000);
});
