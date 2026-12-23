// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Qué se retrata en cada tarjeta de pieza: el diseño, los colores y desde dónde se mira. */
import {
  BOCAS, BRAZOS, CABEZAS, CUERPOS, ESPALDAS, GORROS, NARICES, OJOS, OREJAS, PECHOS, PEINADOS, PERSONAJES, SUELOS,
  type Personaje, type PiezasMuneco,
} from '../src/motor/munecos/catalogo';
import { CUERPOS_GEOMETRICOS } from '../src/motor/figuras';
import type { Encuadre } from '../src/visor/Visor';

export interface Muestra {
  /** Nombre del archivo, sin extensión: «campo-valor». */
  archivo: string;
  plantilla: string;
  /** Cambios que se aplican en orden, como si los hiciera el alumno. */
  cambios: Record<string, unknown>;
  color: string; color2: string;
  /** Lado de la imagen (px). */
  lado: number;
  encuadre?: Encuadre;
}

const PIEL = '#ffc48f', AZUL = '#3b5bdb';
const LADO = 168;
const cabeza: Encuadre = { centro: [0, 0, 60], radio: 34, direccion: [0.45, 0.2, 1] };
const cara: Encuadre = { centro: [0, -8, 57], radio: 21, direccion: [0.12, 0.02, 1] };
const cuerpo: Encuadre = { centro: [0, 0, 28], radio: 36, direccion: [0.4, 0.15, 1] };
const pecho: Encuadre = { centro: [0, -8, 26], radio: 19, direccion: [0.1, 0.08, 1] };
const entero: Encuadre = { centro: [0, 0, 44], radio: 50, direccion: [0.4, 0.15, 1] };
const espalda: Encuadre = { centro: [0, 0, 36], radio: 43, direccion: [-0.75, 0.25, -1] };

/** Un muñeco sencillo para que solo destaque la pieza de la tarjeta. */
const LISO: PiezasMuneco = {
  cabeza: 'redonda', orejas: 'ninguna', ojos: 'brillantes', nariz: 'ninguna', boca: 'sonrisa', peinado: 'ninguno',
  gorro: 'ninguno', cuerpo: 'normal', brazos: 'abajo', pecho: 'nada', espalda: 'nada',
};

const COLORES_PERSONAJE: Record<Personaje, [string, string]> = {
  peque: ['#ffc48f', '#3b5bdb'], heroina: ['#ffb58a', '#d6336c'], robot: ['#b6c2d2', '#12b5a6'], gato: ['#ff9f43', '#3a3f58'],
  oso: ['#b97a4b', '#4a2f20'], conejo: ['#f3eef8', '#e8589a'], dino: ['#6cc24a', '#e8590c'], astronauta: ['#ffc48f', '#5c6bc0'],
  mago: ['#ffd2a6', '#6741d9'], hada: ['#ffd2c2', '#c13fb0'], monstruo: ['#8f6ae0', '#ffd43b'], marciano: ['#8bd450', '#2b2d42'],
  perro: ['#e0b07a', '#7a4a2b'], leon: ['#ffc04d', '#b3541e'], reno: ['#b57b4a', '#d62839'], cerdito: ['#ffb3c1', '#e05780'],
  tortuga: ['#9bd770', '#2f7d4f'], pinguino: ['#2f3e5c', '#ff9f1c'], unicornio: ['#fbf4ff', '#d65db1'], dragon: ['#3fa66a', '#ffb703'],
  pirata: ['#ffc48f', '#2b2d42'], ninja: ['#ffc48f', '#343a55'], cocina: ['#ffc48f', '#eef1f8'], vaquero: ['#e8b083', '#8a4b23'],
  vikingo: ['#ffc9a3', '#c9702b'], musica: ['#a86b45', '#2b2d42'], fantasma: ['#eef3fb', '#3a3f58'], esqueleto: ['#f4f1e6', '#2b2d42'],
  papanoel: ['#ffc9a3', '#d62839'], elfo: ['#ffc9a3', '#2b9348'], nieve: ['#eef3fb', '#2b2d42'],
};

/** Personajes que pasan de la coronilla: se retratan desde un poco más lejos. */
const ALTOS = new Set<Personaje>(['mago', 'reno', 'unicornio', 'pirata', 'cocina', 'papanoel', 'elfo', 'nieve', 'vaquero']);

const pieza = (campo: keyof PiezasMuneco, opciones: readonly { valor: string }[], encuadre: Encuadre, con: Partial<PiezasMuneco> = {}): Muestra[] =>
  opciones.map(({ valor }) => ({
    archivo: `${campo}-${valor}`, plantilla: 'muneco', cambios: { ...LISO, ...con, letraPecho: 'A', icono: 'corazon', [campo]: valor },
    color: PIEL, color2: AZUL, lado: LADO, encuadre,
  }));

export const MUESTRAS: Muestra[] = [
  ...PERSONAJES.map(({ valor }): Muestra => ({
    archivo: `personaje-${valor}`, plantilla: 'muneco', cambios: { personaje: valor },
    color: COLORES_PERSONAJE[valor][0], color2: COLORES_PERSONAJE[valor][1], lado: 240,
    encuadre: { centro: [0, 0, ALTOS.has(valor) ? 53 : 47], radio: ALTOS.has(valor) ? 58 : 51, direccion: [0.45, 0.18, 1] },
  })),
  ...pieza('cabeza', CABEZAS, cabeza),
  ...pieza('orejas', OREJAS, { ...cabeza, centro: [0, 0, 66], radio: 38 }),
  ...pieza('ojos', OJOS, cara, { boca: 'ninguna' }),
  ...pieza('nariz', NARICES, { ...cara, direccion: [0.5, 0.1, 1] }),
  ...pieza('boca', BOCAS, cara),
  ...pieza('peinado', PEINADOS, { ...cabeza, centro: [0, 0, 63], radio: 36 }),
  ...pieza('gorro', GORROS, { ...cabeza, centro: [0, 0, 72], radio: 42 }, { peinado: 'corto' }),
  ...pieza('cuerpo', CUERPOS, cuerpo),
  ...pieza('brazos', BRAZOS, entero),
  ...pieza('pecho', PECHOS, pecho),
  ...pieza('espalda', ESPALDAS, espalda),
  ...SUELOS.map(({ valor }): Muestra => ({
    archivo: `suelo-${valor}`, plantilla: 'muneco', cambios: { ...LISO, suelo: valor, texto: 'LUNA' },
    color: PIEL, color2: AZUL, lado: LADO, encuadre: { centro: [0, 0, 24], radio: 38, direccion: [0.25, 0.3, 1] },
  })),
  ...(['dibujo', 'cartel'] as const).map((valor): Muestra => ({
    archivo: `objeto-${valor}`, plantilla: 'muneco', cambios: { ...LISO, brazos: 'sujeta', objeto: valor, icono: 'estrella', textoCartel: '¡HOLA!' },
    color: PIEL, color2: AZUL, lado: LADO, encuadre: { ...pecho, radio: 25 },
  })),
  ...([['cohete', '#ff6b6b', '#e9ecf5'], ['nieve', '#eef3fb', '#2b2d42'], ['casa', '#ffd8a8', '#e8590c'], ['arbol', '#8d5a34', '#37a44a'],
    ['faro', '#f1f3f9', '#e03131'], ['seta', '#f6e7d2', '#e03131'], ['torre', '#7b5cd6', '#ffc53d'], ['castillo', '#aeb8c9', '#d6336c'], ['tarta', '#8a4b23', '#ff8fab'],
    ['lapiz', '#ff8fab', '#ffc53d'], ['huevo', '#ffd43b', '#e8590c'], ['ovni', '#5c677d', '#37c978'], ['joya', '#343a55', '#22b8cf'], ['tornillo', '#8895a7', '#8895a7'], ['libre', '#4dabf7', '#2b2d42']] as const)
    .map(([valor, color, color2]): Muestra => ({ archivo: `modelo-${valor}`, plantilla: 'figura', cambios: { modelo: valor }, color, color2, lado: 240 })),
  ...CUERPOS_GEOMETRICOS.map((valor): Muestra => ({
    archivo: `figura-${valor}`, plantilla: 'figura', cambios: { modelo: 'libre', forma1: valor }, color: '#4dabf7', color2: AZUL, lado: LADO,
    encuadre: { centro: [0, 0, 20], radio: 31, direccion: [0.5, 0.45, 1] },
  })),
];
