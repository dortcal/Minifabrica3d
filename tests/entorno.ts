/** Preparación común de las pruebas en Node: WASM de Manifold y fuentes desde node_modules. */
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import type { Manifold } from 'manifold-3d';
import { cargarFuente, FUENTES, type FuenteId } from '../src/motor/fuentes';
import { iniciarManifold } from '../src/motor/manifold';
import { prepararKit } from '../src/motor/procesar';

const require = createRequire(import.meta.url);

export async function entorno() {
  const wasm = await iniciarManifold();
  const kit = prepararKit(wasm);
  for (const id of Object.keys(FUENTES) as FuenteId[]) {
    await cargarFuente(id, async (info) => {
      const b = await readFile(require.resolve(info.archivo));
      return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer;
    });
  }
  return { wasm, kit };
}

/**
 * Recorre la pieza capa a capa y devuelve lo que se imprimiría en el aire (vacío = no necesita soportes).
 * Se admite un vuelo de 50° y, además, `vuelo` mm: lo que sobresale un relieve o un puente corto.
 */
export function zonasSinApoyo(s: Manifold, vuelo: number, capa = 0.6): string[] {
  const alto = s.boundingBox().max[2];
  const malas: string[] = [];
  let abajo = s.slice(capa / 2);
  for (let z = capa / 2; z + capa < alto; z += capa) {
    const arriba = s.slice(z + capa);
    const aire = arriba.subtract(abajo.offset(capa * Math.tan((50 * Math.PI) / 180) + vuelo, 'Round', 2, 16));
    const area = aire.isEmpty() ? 0 : aire.area();
    if (area > 0.6) malas.push(`z = ${z.toFixed(1)}: ${area.toFixed(1)} mm²`);
    abajo = arriba;
  }
  return malas;
}
