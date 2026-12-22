// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Página auxiliar (no se publica): deja en `window.dibujar` una función que construye un diseño con el
 * motor real y devuelve su imagen. La usa `scripts/muestras.mjs` para hacer las tarjetas de piezas.
 */
import wasmUrl from 'manifold-3d/manifold.wasm?url';
import redonda from '@fontsource/fredoka/files/fredoka-latin-700-normal.woff?url';
import { cargarFuente } from '../src/motor/fuentes';
import { iniciarManifold } from '../src/motor/manifold';
import { procesar } from '../src/motor/procesar';
import { PLANTILLAS } from '../src/plantillas/registro';
import { aplicarCambio, normalizarParametros } from '../src/plantillas/tipos';
import { Visor } from '../src/visor/Visor';
import { MUESTRAS, type Muestra } from './catalogo-muestras';

const wasm = await iniciarManifold(wasmUrl);
await cargarFuente('redonda', async () => (await fetch(redonda)).arrayBuffer());
const visor = new Visor(document.getElementById('v')!, '#ff7a1a', true);

const dibujar = (o: Muestra) => {
  const pl = PLANTILLAS[o.plantilla];
  let p = normalizarParametros(pl, {});
  for (const [k, v] of Object.entries(o.cambios)) p = aplicarCambio(pl, p, k as never, v);
  const r = procesar(wasm, pl, p, undefined, { dosColores: true });
  visor.setColor(o.color);
  visor.setColor2(o.color2);
  visor.setMalla(r.malla, true, r.partes);
  return { imagen: visor.captura(o.lado, o.lado, o.encuadre), informe: r.informe, ms: r.milisegundos };
};

Object.assign(window, { MUESTRAS, dibujar });
