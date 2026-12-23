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
import cursiva from '@fontsource/pacifico/files/pacifico-latin-400-normal.woff?url';
import videojuego from '@fontsource/pixelify-sans/files/pixelify-sans-latin-700-normal.woff?url';
import { cargarFuente, type FuenteId } from '../motor/fuentes';
import { iniciarManifold } from '../motor/manifold';
import { miniaturas } from '../motor/miniaturas';
import { procesar } from '../motor/procesar';
import type { Malla, NombresPartes, PartesColor } from '../motor/tipos';
import { PLANTILLAS } from '../plantillas/registro';
import { MIME } from '../exportar/formatos';
import { aOBJ } from '../exportar/obj';
import { aSTLBinario } from '../exportar/stl';
import { a3MF, a3MFDosColores } from '../exportar/tresmf';
import type { Peticion, Respuesta } from './mensajes';

const URL_FUENTES: Record<FuenteId, string> = { redonda, divertida, clara, deportiva, cursiva, videojuego };
const ctx = self as unknown as DedicatedWorkerGlobalScope;
const responder = (r: Respuesta, transferir: Transferable[] = []) => ctx.postMessage(r, transferir);

let ultimaMalla: Malla | null = null;
let ultimasPartes: PartesColor | null = null;
let ultimosNombres: NombresPartes | undefined;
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
      const r = procesar(m, plantilla, p.parametros, undefined, { dosColores: p.dosColores });
      ultimaMalla = r.malla;
      ultimasPartes = r.partes ?? null;
      ultimosNombres = plantilla.partesColor;
      // Se envían copias para conservar las mallas para exportar.
      const copia = (x: Malla): Malla => ({ posiciones: x.posiciones.slice(), indices: x.indices.slice() });
      const { posiciones, indices } = copia(r.malla);
      const partes = r.partes && { base: copia(r.partes.base), detalle: copia(r.partes.detalle) };
      const transferir: Transferable[] = [posiciones.buffer, indices.buffer];
      if (partes) for (const x of [partes.base, partes.detalle]) transferir.push(x.posiciones.buffer, x.indices.buffer);
      responder({ tipo: 'resultado', id: p.id, parametros: r.parametros as Record<string, unknown>, posiciones, indices, partes, informe: r.informe, plano: r.plano, efectivos: r.efectivos, montaje: r.montaje, milisegundos: r.milisegundos },
        transferir);
    } else if (p.tipo === 'exportar') {
      if (!ultimaMalla) throw new Error('Todavía no hay ningún modelo para descargar.');
      // STL y OBJ van sin colores: siempre son la pieza entera. El 3MF lleva las dos partes si las hay.
      const bytes = p.formato === 'stl'
        ? aSTLBinario(ultimaMalla, p.nombre)
        : p.formato === 'obj'
          ? aOBJ(ultimaMalla, p.nombre)
          : ultimasPartes
            ? a3MFDosColores(ultimasPartes, { nombre: p.nombre, color: p.color, color2: p.color2, partes: ultimosNombres })
            : a3MF(ultimaMalla, { nombre: p.nombre, color: p.color });
      responder({ tipo: 'archivo', id: p.id, bytes, extension: p.formato, mime: MIME[p.formato] }, [bytes.buffer]);
    } else if (p.tipo === 'miniaturas') {
      responder({ tipo: 'miniaturas', id: p.id, miniaturas: miniaturas(await wasm) });
    }
  } catch (err) {
    responder({ tipo: 'error', id: p.id, mensaje: err instanceof Error ? err.message : String(err) });
  }
};

wasm.then(() => responder({ tipo: 'listo' }));
