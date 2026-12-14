/** Preparación común de las pruebas en Node: WASM de Manifold y fuentes desde node_modules. */
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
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
