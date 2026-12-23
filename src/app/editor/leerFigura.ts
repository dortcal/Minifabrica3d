// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Lee un dibujo del alumno en el propio navegador y lo separa en silueta y zonas de color (motor/figura.ts). */
import { codificarFigura, figuraDePixeles } from '../../motor/figura';
import { ErrorImagen, pixelesDeArchivo } from './leerImagen';

/** Resolución de lectura: cuatro veces la rejilla final, para que las líneas finas no se pierdan. */
const LADO_LECTURA = 960;

export interface FiguraParaGuardar { codigo: string; alturas: string; segundo: string; rellenar: boolean }

export async function leerFigura(archivo: File): Promise<FiguraParaGuardar> {
  const { data, ancho, alto } = await pixelesDeArchivo(archivo, LADO_LECTURA);
  const r = figuraDePixeles(data, ancho, alto);
  if (!r) throw new ErrorImagen('Tu dibujo está en blanco o es del mismo color que el fondo.');
  return { codigo: codificarFigura(r.figura), alturas: r.alturas, segundo: r.segundo, rellenar: r.rellenar };
}
