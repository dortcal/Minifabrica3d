// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Exportador OBJ (Wavefront, texto): una línea «v x y z» por vértice y una «f a b c» por triángulo,
 * con índices que empiezan en 1. Los vértices se comparten entre triángulos, así que la pieza sigue cerrada.
 * OBJ no guarda unidades: escribimos milímetros y z hacia arriba, igual que en el STL.
 * Va sin colores a propósito: necesitarían un segundo archivo (.mtl) que se pierde al copiar solo el .obj.
 */
import type { Malla } from '../motor/tipos';
import { APLICACION_ASCII } from '../creditos';
import { num } from './numeros';

/** Una sola línea de ASCII: ni tildes ni saltos que algún programa pueda leer mal. */
const ascii = (s: string) => s.normalize('NFD').replace(/[^\x20-\x7e]/g, '').trim();

export function aOBJ(malla: Malla, nombre = 'Mi diseno'): Uint8Array {
  const { posiciones: v, indices: t } = malla;
  const titulo = ascii(nombre) || 'Mi diseno';
  const lineas = [`# ${titulo} - ${APLICACION_ASCII} - unidades: mm`, `o ${titulo.replace(/\s+/g, '_')}`];
  for (let i = 0; i < v.length; i += 3) lineas.push(`v ${num(v[i])} ${num(v[i + 1])} ${num(v[i + 2])}`);
  for (let i = 0; i < t.length; i += 3) lineas.push(`f ${t[i] + 1} ${t[i + 1] + 1} ${t[i + 2] + 1}`);
  return new TextEncoder().encode(`${lineas.join('\n')}\n`);
}
