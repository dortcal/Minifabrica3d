// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Textos de la interfaz del editor: nombres de los pasos, consejos y formato de números. */
import type { GrupoId } from '../../plantillas/tipos';

export const NOMBRE_PASO: Record<GrupoId, string> = {
  forma: 'Forma',
  texto: 'Texto',
  decoracion: 'Dibujo',
  estilo: 'Estilo',
  medidas: 'Tamaño',
  acabado: 'Letras',
  iman: 'Imán',
  fijacion: 'Colgar',
  uso: 'Para qué',
};

export const CONSEJO: Record<GrupoId, string> = {
  forma: 'El corazón, la estrella y la nube guardan su forma: si cambias el largo, el alto cambia solo.',
  texto: 'Las palabras cortas se leen mejor. Si no caben, las letras se hacen más pequeñas solas.',
  decoracion: 'Un dibujo sencillo sale mejor en la impresora. Déjalo en un hueco libre, sin tapar las letras.',
  estilo: 'Las franjas y el borde sobresalen igual que las letras. Si las quitas, la camiseta queda más sencilla.',
  medidas: 'Más grueso es más fuerte, pero tarda más en imprimirse.',
  acabado: 'Las letras que sobresalen se notan con el dedo. Las hundidas parecen grabadas.',
  iman: 'Mejor un imán de neodimio (plateado y brillante): pequeño pero muy fuerte. Mídelo con una regla antes de elegirlo.',
  fijacion: 'Para colgarla en un clavo, elige el agujero de arriba. Para atornillarla, los dos agujeros.',
  uso: 'Para la nevera hace falta un imán pequeño. Para colgar, la camiseta lleva una anilla en el cuello, como en una percha.',
};

const formato = (decimales: number) => new Intl.NumberFormat('es-ES', { minimumFractionDigits: decimales, maximumFractionDigits: decimales });

export const decimalesDePaso = (paso: number) => (paso >= 1 ? 0 : paso >= 0.1 ? 1 : 2);
export const mm = (valor: number, decimales = 1) => `${formato(decimales).format(valor)} mm`;

/** Comparación con objetos conocidos para que el tamaño se entienda (medidas aproximadas). */
export function comparaTamano(mayorMm: number): string {
  if (mayorMm <= 30) return 'más o menos como una moneda de 2 euros';
  if (mayorMm <= 60) return 'más o menos como una goma de borrar';
  if (mayorMm <= 95) return 'más o menos como una tarjeta';
  if (mayorMm <= 160) return 'más o menos como un móvil';
  return 'más grande que un móvil';
}

/**
 * Diámetro de las monedas de euro en mm (Reglamento (CE) n.º 975/98). Sirven para que el alumno se
 * haga una idea del tamaño del imán. Ojo: el euro mide 23,25 mm; la de 2 euros, 25,75 mm.
 */
const MONEDAS: { nombre: string; diametro: number }[] = [
  { nombre: '1 céntimo', diametro: 16.25 }, { nombre: '2 céntimos', diametro: 18.75 },
  { nombre: '10 céntimos', diametro: 19.75 }, { nombre: '5 céntimos', diametro: 21.25 },
  { nombre: '20 céntimos', diametro: 22.25 }, { nombre: '1 euro', diametro: 23.25 },
  { nombre: '50 céntimos', diametro: 24.25 }, { nombre: '2 euros', diametro: 25.75 },
];

/** «Un poco más pequeño que una moneda de 2 euros» si hay una moneda algo mayor (hasta 1,5 mm); si no, nada. */
export function comparaMoneda(diametroMm: number): string | null {
  const moneda = MONEDAS.find((m) => m.diametro >= diametroMm && m.diametro - diametroMm <= 1.5);
  if (!moneda) return null;
  return moneda.diametro - diametroMm < 0.3
    ? `Mide casi lo mismo que una moneda de ${moneda.nombre}.`
    : `Es un poco más pequeño que una moneda de ${moneda.nombre}.`;
}

/** Frase corta con la medida del imán redondo que hay que comprar. */
export const textoImanDisco = (diametro: number, grosor: number) =>
  `Necesitas un imán redondo de neodimio de ${mm(diametro, diametro % 1 ? 1 : 0)} de ancho y ${mm(grosor, grosor % 1 ? 1 : 0)} de grueso.`;
