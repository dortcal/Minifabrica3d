import { beforeAll, describe, expect, it } from 'vitest';
import type { Kit } from '../src/motor/kit';
import { FORMAS, ICONOS, PROPORCION_NATURAL } from '../src/motor/formas';
import { conArena, tamanoArenaActual } from '../src/motor/memoria';
import { miniaturas } from '../src/motor/miniaturas';
import { PLANTILLAS } from '../src/plantillas/registro';
import { aplicarCambio, type Plantilla } from '../src/plantillas/tipos';
import { entorno } from './entorno';

let kit: Kit;
let wasm: Awaited<ReturnType<typeof entorno>>['wasm'];
beforeAll(async () => ({ kit, wasm } = await entorno()));

type P = { forma: string; ancho: number; alto: number };

describe('proporción natural de las formas', () => {
  it.each(FORMAS.filter((f) => PROPORCION_NATURAL[f] !== null))('%s coincide con su perfil', (forma) => {
    const r = conArena(() => { const t = kit.tamano(kit.perfilForma(forma)); return t.ancho / t.alto; });
    expect(r).toBeCloseTo(PROPORCION_NATURAL[forma]!, 2);
  });
});

describe('aplicarCambio mantiene las proporciones', () => {
  const ll = PLANTILLAS.llavero as Plantilla<P>;
  it('al elegir corazón propone medidas de corazón y no un corazón estirado', () => {
    const p = aplicarCambio(ll, ll.valoresIniciales, 'forma', 'corazon');
    expect(p.ancho / p.alto).toBeCloseTo(PROPORCION_NATURAL.corazon!, 1);
    expect(p.ancho).toBeGreaterThan(30);
  });
  it('en una forma fija, cambiar el ancho arrastra el alto', () => {
    const c = aplicarCambio(ll, ll.valoresIniciales, 'forma', 'circulo');
    const p = aplicarCambio(ll, c, 'ancho', 44);
    expect(p.ancho).toBe(44);
    expect(p.alto).toBe(44);
  });
  it('al volver al rectángulo recupera las medidas de partida', () => {
    const c = aplicarCambio(ll, ll.valoresIniciales, 'forma', 'estrella');
    const p = aplicarCambio(ll, c, 'forma', 'rectangulo');
    expect([p.ancho, p.alto]).toEqual([ll.valoresIniciales.ancho, ll.valoresIniciales.alto]);
  });
  it('en el rectángulo ancho y alto son independientes', () => {
    const p = aplicarCambio(ll, ll.valoresIniciales, 'ancho', 70);
    expect([p.ancho, p.alto]).toEqual([70, ll.valoresIniciales.alto]);
  });
  it('respeta los rangos aunque la proporción pida más', () => {
    const c = aplicarCambio(ll, ll.valoresIniciales, 'forma', 'nube');
    const p = aplicarCambio(ll, c, 'ancho', 999);
    expect(p.ancho).toBe(90);
  });
});

describe('miniaturas para la interfaz', () => {
  it('hay contorno para cada forma e icono y no quedan objetos WASM vivos', () => {
    const m = miniaturas(wasm);
    for (const f of FORMAS) expect(m.formas[f].length).toBeGreaterThan(0);
    for (const i of ICONOS) {
      if (i === 'ninguno') expect(m.iconos[i]).toEqual([]);
      else expect(m.iconos[i].length).toBeGreaterThan(0);
    }
    expect(tamanoArenaActual()).toBe(0);
  });
});
