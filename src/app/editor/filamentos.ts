// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Paleta de filamentos del selector de color: 15 colores habituales en PLA, ordenados como el arcoíris
 * y después marrón y los neutros. Los diseños guardan el hex, así que los colores que ya existían
 * conservan su valor exacto para que los diseños antiguos sigan cargando con su color.
 * La distancia mínima entre dos colores (CIEDE2000) se comprueba en tests/filamentos.test.ts.
 */
export interface Filamento {
  nombre: string;
  hex: string;
}

export const FILAMENTOS: readonly Filamento[] = [
  { nombre: 'Rojo', hex: '#d7263d' },
  { nombre: 'Naranja', hex: '#ff6b2c' },
  { nombre: 'Amarillo', hex: '#ffc531' },
  { nombre: 'Lima', hex: '#c0e03a' },
  { nombre: 'Verde', hex: '#43b049' },
  { nombre: 'Turquesa', hex: '#12b5a6' },
  { nombre: 'Celeste', hex: '#6cc4f0' },
  { nombre: 'Azul', hex: '#3d7bf7' },
  { nombre: 'Violeta', hex: '#a86ee6' },
  { nombre: 'Morado', hex: '#7b2d8e' },
  { nombre: 'Rosa', hex: '#f2559a' },
  { nombre: 'Marrón', hex: '#8b5a36' },
  { nombre: 'Blanco', hex: '#f3f2ee' },
  { nombre: 'Gris', hex: '#9b9ea6' },
  { nombre: 'Negro', hex: '#2e3038' },
];

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));

/** El filamento más parecido a un color cualquiera (distancia «redmean», cercana a lo que ve el ojo). */
export function filamentoParecido(hex: string): Filamento {
  const [r, g, b] = rgb(hex);
  const distancia = (f: Filamento) => {
    const [r2, g2, b2] = rgb(f.hex), m = (r + r2) / 2;
    return (2 + m / 256) * (r - r2) ** 2 + 4 * (g - g2) ** 2 + (2 + (255 - m) / 256) * (b - b2) ** 2;
  };
  return FILAMENTOS.reduce((mejor, f) => (distancia(f) < distancia(mejor) ? f : mejor));
}

/** Color de un diseño nuevo (el naranja de siempre). */
export const COLOR_POR_DEFECTO = '#ff6b2c';

/** Nombre del filamento con ese color, o undefined si el color no está en la paleta (p. ej. un archivo editado a mano). */
export function nombreFilamento(hex: string | null | undefined): string | undefined {
  if (!hex) return undefined;
  const h = hex.toLowerCase();
  return FILAMENTOS.find((f) => f.hex === h)?.nombre;
}
