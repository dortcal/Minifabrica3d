// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/// <reference lib="webworker" />
/**
 * Worker de geometría: aquí corre Manifold (WASM) para que la interfaz nunca se congele.
 * La exportación usa SIEMPRE la última malla calculada: lo que se ve es lo que se descarga.
 */
import wasmUrl from 'manifold-3d/manifold.wasm?url';
import redonda from '@fontsource/fredoka/files/fredoka-latin-700-normal.woff?url';
import divertida from '@fontsource/baloo-2/files/baloo-2-latin-800-normal.woff?url';
import clara from '@fontsource/atkinson-hyperlegible/files/atkinson-hyperlegible-latin-700-normal.woff?url';
import deportiva from '@fontsource/oswald/files/oswald-latin-700-normal.woff?url';
import { cargarFuente, type FuenteId } from '../motor/fuentes';
import { iniciarManifold } from '../motor/manifold';
import { miniaturas } from '../motor/miniaturas';
import { procesar } from '../motor/procesar';
import type { Malla } from '../motor/tipos';
import { PLANTILLAS } from '../plantillas/registro';
import { aSTLBinario } from '../exportar/stl';
import { a3MF } from '../exportar/tresmf';
import type { Peticion, Respuesta } from './mensajes';

const URL_FUENTES: Record<FuenteId, string> = { redonda, divertida, clara, deportiva };
const ctx = self as unknown as DedicatedWorkerGlobalScope;
const responder = (r: Respuesta, transferir: Transferable[] = []) => ctx.postMessage(r, transferir);

let ultimaMalla: Malla | null = null;
const wasm = iniciarManifold(wasmUrl);

ctx.onmessage = async (e: MessageEvent<Peticion>) => {
  const p = e.data;
  try {
    if (p.tipo === 'procesar') {
      const plantilla = PLANTILLAS[p.plantilla];
      if (!plantilla) throw new Error(`Plantilla desconocida: ${p.plantilla}`);
      const m = await wasm;
      const fuentes = plantilla.fuentesNecesarias({ ...plantilla.valoresIniciales, ...p.parametros }) as FuenteId[];
      await Promise.all(fuentes.map((id) => cargarFuente(id, async () => (await fetch(URL_FUENTES[id])).arrayBuffer())));
      const r = procesar(m, plantilla, p.parametros);
      ultimaMalla = r.malla;
      // Se envían copias para conservar la malla para exportar.
      const posiciones = r.malla.posiciones.slice();
      const indices = r.malla.indices.slice();
      responder({ tipo: 'resultado', id: p.id, parametros: r.parametros as Record<string, unknown>, posiciones, indices, informe: r.informe, plano: r.plano, efectivos: r.efectivos, milisegundos: r.milisegundos },
        [posiciones.buffer, indices.buffer]);
    } else if (p.tipo === 'exportar') {
      if (!ultimaMalla) throw new Error('Todavía no hay ningún modelo para descargar.');
      const bytes = p.formato === 'stl' ? aSTLBinario(ultimaMalla, p.nombre) : a3MF(ultimaMalla, { nombre: p.nombre, color: p.color });
      responder({ tipo: 'archivo', id: p.id, bytes, extension: p.formato,
        mime: p.formato === 'stl' ? 'model/stl' : 'model/3mf' }, [bytes.buffer]);
    } else if (p.tipo === 'miniaturas') {
      responder({ tipo: 'miniaturas', id: p.id, miniaturas: miniaturas(await wasm) });
    }
  } catch (err) {
    responder({ tipo: 'error', id: p.id, mensaje: err instanceof Error ? err.message : String(err) });
  }
};

wasm.then(() => responder({ tipo: 'listo' }));
