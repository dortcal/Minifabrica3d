// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** El muñeco con cada dibujo en las manos: una sola pieza y sin soportes. En archivo aparte para que corra en paralelo. */
import { beforeAll, describe, expect, it } from 'vitest';
import type { ManifoldToplevel } from 'manifold-3d';
import { fuenteCargada } from '../src/motor/fuentes';
import type { Kit } from '../src/motor/kit';
import { conArena } from '../src/motor/memoria';
import { PERSONAJES } from '../src/motor/munecos/catalogo';
import { procesar } from '../src/motor/procesar';
import { muneco, type ParamsMuneco } from '../src/plantillas/muneco';
import { normalizarParametros, OPCIONES_ICONO } from '../src/plantillas/tipos';
import { entorno, zonasSinApoyo } from './entorno';

let wasm: ManifoldToplevel;
let kit: Kit;
beforeAll(async () => { ({ wasm, kit } = await entorno()); });

const DIBUJOS = OPCIONES_ICONO.map((o) => o.valor).filter((v) => v !== 'imagen' && v !== 'ninguno');

describe('dibujos en las manos del muñeco', () => {
  // Los dos casos más exigentes, con todos los dibujos; los otros dos, con uno de cada cuatro (cada caso tarda medio segundo).
  it.each([['normal', 50, 1], ['barriga', 110, 1], ['normal', 110, 4], ['fantasma', 80, 4]] as const)('cuerpo %s, %i mm (uno de cada %i)', (cuerpo, altura, cada) => {
    for (const icono of DIBUJOS.filter((_, i) => i % cada === 0)) {
      const p = { ...PERSONAJES[0].piezas, espalda: 'nada', brazos: 'sujeta', objeto: 'dibujo', cuerpo, altura, icono } as Partial<ParamsMuneco>;
      const { informe } = procesar(wasm, muneco, p);
      expect(informe.piezas, icono).toBe(1);
      expect(informe.avisos.map((a) => a.codigo).filter((c) => c !== 'A9_GRANDE' && c !== 'A1_FINO'), icono).toEqual([]);
      const enElAire = conArena(() => zonasSinApoyo(muneco.build(normalizarParametros(muneco, p), { kit, fuente: fuenteCargada }).solido, 1.6));
      expect(enElAire, icono).toEqual([]);
    }
  }, 300_000);
});
