// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * El Arena debe liberar TODO lo que crean los métodos de Manifold. Si un método no queda envuelto, la
 * fuga no se ve en los contadores: por eso aquí se pregunta a cada objeto si de verdad se ha borrado.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import type { ManifoldToplevel } from 'manifold-3d';
import { conArena } from '../src/motor/memoria';
import { entorno } from './entorno';

let wasm: ManifoldToplevel;
beforeAll(async () => { ({ wasm } = await entorno()); });

type Objeto = { isDeleted(): boolean };
const CASOS: Record<string, (w: ManifoldToplevel) => unknown[]> = {
  'perfiles 2D': ({ CrossSection: C }) => {
    const c = C.circle(10, 32);
    return [c, c.translate([1, 0]), c.offset(1), c.simplify(0.1), c.add(C.square([5, 5])), ...c.decompose(), C.union([c, C.square([5, 5])])];
  },
  'extrusión y revolución': ({ CrossSection: C }) => [C.circle(10, 32).extrude(5), C.circle(3, 32).translate([10, 0]).revolve(32)],
  'movimientos y cortes': ({ Manifold: M }) => {
    const e = M.sphere(10, 32);
    return [e, e.translate([1, 2, 3]), e.rotate([10, 0, 0]), e.scale(2), e.mirror([1, 0, 0]), e.trimByPlane([0, 0, 1], 0), ...e.splitByPlane([0, 0, 1], 0), ...e.decompose()];
  },
  'uniones y restas': ({ Manifold: M }) => {
    const [a, b] = [M.sphere(10, 32), M.cube([10, 10, 10])];
    return [a.add(b), a.subtract(b), a.intersect(b), M.union([a, b]), M.difference([a, b]), M.hull([a, b])];
  },
  'cortes a 2D y deformación': ({ Manifold: M }) => {
    const e = M.sphere(10, 32);
    return [e.slice(1), e.project(), e.warp((v) => { v[0] += 1; })];
  },
};

describe('memoria WASM', () => {
  it.each(Object.entries(CASOS))('%s: no queda ningún objeto vivo', (_, crear) => {
    const objetos = conArena(() => crear(wasm)) as Objeto[];
    expect(objetos.map((o) => o.isDeleted())).toEqual(objetos.map(() => true));
  });
});
