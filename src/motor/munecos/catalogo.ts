// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Piezas de los muñecos (datos puros, sin WASM): lo usan el motor, la plantilla y la interfaz.
 * Añadir una pieza = añadirla aquí, construirla en su archivo y volver a hacer las muestras
 * (`npm run muestras`).
 */
import type { Icono } from '../formas';

type Opcion = { readonly valor: string; readonly etiqueta: string };
type Valor<T extends readonly Opcion[]> = T[number]['valor'];

export const CABEZAS = [
  { valor: 'redonda', etiqueta: 'Redonda' }, { valor: 'alargada', etiqueta: 'Alargada' }, { valor: 'ancha', etiqueta: 'Ancha' },
  { valor: 'cuadrada', etiqueta: 'Cuadrada' }, { valor: 'marciana', etiqueta: 'Marciana' },
] as const;
export const OREJAS = [
  { valor: 'ninguna', etiqueta: 'Sin orejas' }, { valor: 'persona', etiqueta: 'Persona' }, { valor: 'gato', etiqueta: 'Gato' },
  { valor: 'oso', etiqueta: 'Oso' }, { valor: 'conejo', etiqueta: 'Conejo' }, { valor: 'antenas', etiqueta: 'Antenas' },
  { valor: 'cuernos', etiqueta: 'Cuernos' }, { valor: 'cresta', etiqueta: 'Cresta dino' }, { valor: 'tornillos', etiqueta: 'Tornillos' },
  { valor: 'perro', etiqueta: 'Perro' }, { valor: 'elfo', etiqueta: 'Puntiagudas' }, { valor: 'leon', etiqueta: 'Melena de león' }, { valor: 'reno', etiqueta: 'Reno' }, { valor: 'unicornio', etiqueta: 'Unicornio' },
] as const;
export const OJOS = [
  { valor: 'brillantes', etiqueta: 'Brillantes' }, { valor: 'grandes', etiqueta: 'Grandes' }, { valor: 'felices', etiqueta: 'Felices' },
  { valor: 'gafas', etiqueta: 'Gafas' }, { valor: 'guino', etiqueta: 'Guiño' }, { valor: 'robot', etiqueta: 'Robot' },
  { valor: 'ciclope', etiqueta: 'Un solo ojo' }, { valor: 'enfadados', etiqueta: 'Enfadados' },
  { valor: 'dormidos', etiqueta: 'Dormidos' }, { valor: 'sol', etiqueta: 'Gafas de sol' }, { valor: 'parche', etiqueta: 'Parche' }, { valor: 'corazones', etiqueta: 'Corazones' }, { valor: 'estrellas', etiqueta: 'Estrellas' },
] as const;
export const NARICES = [
  { valor: 'ninguna', etiqueta: 'Sin nariz' }, { valor: 'bolita', etiqueta: 'Bolita' }, { valor: 'hocico', etiqueta: 'Hocico' },
  { valor: 'gato', etiqueta: 'Bigotes' }, { valor: 'pico', etiqueta: 'Pico' },
  { valor: 'payaso', etiqueta: 'Bola grande' }, { valor: 'cerdo', etiqueta: 'Cerdito' }, { valor: 'zanahoria', etiqueta: 'Zanahoria' }, { valor: 'bigote', etiqueta: 'Bigote' },
] as const;
export const BOCAS = [
  { valor: 'sonrisa', etiqueta: 'Sonrisa' }, { valor: 'risa', etiqueta: 'Risa' }, { valor: 'sorpresa', etiqueta: 'Sorpresa' },
  { valor: 'colmillos', etiqueta: 'Colmillos' }, { valor: 'rejilla', etiqueta: 'Robot' }, { valor: 'ninguna', etiqueta: 'Sin boca' },
  { valor: 'lengua', etiqueta: 'Lengua fuera' }, { valor: 'dientes', etiqueta: 'Dientes' }, { valor: 'triste', etiqueta: 'Triste' }, { valor: 'barba', etiqueta: 'Barba' },
] as const;
export const PEINADOS = [
  { valor: 'ninguno', etiqueta: 'Sin pelo' }, { valor: 'corto', etiqueta: 'Corto' }, { valor: 'pincho', etiqueta: 'De punta' },
  { valor: 'rizado', etiqueta: 'Rizado' }, { valor: 'largo', etiqueta: 'Largo' }, { valor: 'coletas', etiqueta: 'Coletas' },
  { valor: 'mono', etiqueta: 'Moño' }, { valor: 'cresta', etiqueta: 'Cresta' },
  { valor: 'afro', etiqueta: 'Afro' }, { valor: 'trenzas', etiqueta: 'Trenzas' },
] as const;
export const GORROS = [
  { valor: 'ninguno', etiqueta: 'Nada' }, { valor: 'gorra', etiqueta: 'Gorra al revés' }, { valor: 'corona', etiqueta: 'Corona' },
  { valor: 'mago', etiqueta: 'Mago' }, { valor: 'chistera', etiqueta: 'Chistera' }, { valor: 'casco', etiqueta: 'Astronauta' },
  { valor: 'vikingo', etiqueta: 'Vikingo' }, { valor: 'navidad', etiqueta: 'Navidad' }, { valor: 'birrete', etiqueta: 'Graduación' },
  { valor: 'lazo', etiqueta: 'Lazo' },
  { valor: 'lana', etiqueta: 'Gorro de lana' }, { valor: 'auriculares', etiqueta: 'Auriculares' }, { valor: 'pirata', etiqueta: 'Pirata' }, { valor: 'vaquero', etiqueta: 'Vaquero' }, { valor: 'chef', etiqueta: 'Cocina' }, { valor: 'ninja', etiqueta: 'Ninja' },
] as const;
export const CUERPOS = [
  { valor: 'normal', etiqueta: 'Normal' }, { valor: 'barriga', etiqueta: 'Barrigón' }, { valor: 'vestido', etiqueta: 'Túnica o vestido' },
  { valor: 'robot', etiqueta: 'Robot' },
  { valor: 'pantalon', etiqueta: 'Con pantalón' }, { valor: 'fantasma', etiqueta: 'Fantasma' },
] as const;
export const BRAZOS = [
  { valor: 'abajo', etiqueta: 'Tranquilo' }, { valor: 'saludo', etiqueta: '¡Hola!' }, { valor: 'arriba', etiqueta: '¡Bien!' },
  { valor: 'sujeta', etiqueta: 'Sujeta algo' },
  { valor: 'jarras', etiqueta: 'En jarras' },
] as const;
export const PECHOS = [
  { valor: 'nada', etiqueta: 'Nada' }, { valor: 'letra', etiqueta: 'Letra o número' }, { valor: 'botones', etiqueta: 'Botones' },
  { valor: 'barriga', etiqueta: 'Barriga' }, { valor: 'dibujo', etiqueta: 'Un dibujo' }, { valor: 'panel', etiqueta: 'Mandos' },
  { valor: 'pajarita', etiqueta: 'Pajarita' }, { valor: 'rayas', etiqueta: 'Rayas' }, { valor: 'huesos', etiqueta: 'Huesos' },
] as const;
export const ESPALDAS = [
  { valor: 'nada', etiqueta: 'Nada' }, { valor: 'capa', etiqueta: 'Capa' }, { valor: 'alas', etiqueta: 'Alas' },
  { valor: 'mochila', etiqueta: 'Mochila' }, { valor: 'cola', etiqueta: 'Cola' },
  { valor: 'caparazon', etiqueta: 'Caparazón' }, { valor: 'cohetes', etiqueta: 'Cohetes' },
] as const;
export const SUELOS = [
  { valor: 'ninguna', etiqueta: 'Sin peana' }, { valor: 'redonda', etiqueta: 'Redonda' }, { valor: 'cuadrada', etiqueta: 'Rectangular' },
] as const;

export type Cabeza = Valor<typeof CABEZAS>;
export type Orejas = Valor<typeof OREJAS>;
export type Ojos = Valor<typeof OJOS>;
export type Nariz = Valor<typeof NARICES>;
export type Boca = Valor<typeof BOCAS>;
export type Peinado = Valor<typeof PEINADOS>;
export type Gorro = Valor<typeof GORROS>;
export type Cuerpo = Valor<typeof CUERPOS>;
export type Brazos = Valor<typeof BRAZOS>;
export type Pecho = Valor<typeof PECHOS>;
export type Espalda = Valor<typeof ESPALDAS>;
export type Suelo = Valor<typeof SUELOS>;

/** Todo lo que se elige pieza a pieza. */
export interface PiezasMuneco {
  cabeza: Cabeza; orejas: Orejas; ojos: Ojos; nariz: Nariz; boca: Boca;
  peinado: Peinado; gorro: Gorro; cuerpo: Cuerpo; brazos: Brazos; pecho: Pecho; espalda: Espalda;
}

/** Títulos bajo los que salen los personajes, en este orden. */
export const TEMAS_PERSONAJE = ['Personas', 'Animales', 'Fantasía', 'Navidad'] as const;

/**
 * Personajes para empezar: cada uno es una combinación de piezas que luego se puede cambiar.
 * `icono` es el dibujo que lleva en el pecho o en las manos.
 */
export const PERSONAJES = [
  { valor: 'peque', etiqueta: 'Peque', tema: 'Personas', piezas: { cabeza: 'redonda', orejas: 'persona', ojos: 'brillantes', nariz: 'bolita', boca: 'sonrisa', peinado: 'corto', gorro: 'ninguno', cuerpo: 'normal', brazos: 'saludo', pecho: 'letra', espalda: 'mochila' } },
  { valor: 'heroina', etiqueta: 'Superhéroe', tema: 'Personas', piezas: { cabeza: 'redonda', orejas: 'ninguna', ojos: 'enfadados', nariz: 'ninguna', boca: 'sonrisa', peinado: 'pincho', gorro: 'ninguno', cuerpo: 'normal', brazos: 'arriba', pecho: 'dibujo', espalda: 'capa' }, icono: 'rayo' },
  { valor: 'robot', etiqueta: 'Robot', tema: 'Fantasía', piezas: { cabeza: 'cuadrada', orejas: 'tornillos', ojos: 'robot', nariz: 'ninguna', boca: 'rejilla', peinado: 'ninguno', gorro: 'ninguno', cuerpo: 'robot', brazos: 'abajo', pecho: 'panel', espalda: 'nada' } },
  { valor: 'gato', etiqueta: 'Gato', tema: 'Animales', piezas: { cabeza: 'ancha', orejas: 'gato', ojos: 'grandes', nariz: 'gato', boca: 'sonrisa', peinado: 'ninguno', gorro: 'ninguno', cuerpo: 'normal', brazos: 'abajo', pecho: 'barriga', espalda: 'cola' } },
  { valor: 'oso', etiqueta: 'Oso', tema: 'Animales', piezas: { cabeza: 'redonda', orejas: 'oso', ojos: 'brillantes', nariz: 'hocico', boca: 'ninguna', peinado: 'ninguno', gorro: 'ninguno', cuerpo: 'barriga', brazos: 'sujeta', pecho: 'nada', espalda: 'nada' } },
  { valor: 'conejo', etiqueta: 'Conejo', tema: 'Animales', piezas: { cabeza: 'redonda', orejas: 'conejo', ojos: 'felices', nariz: 'gato', boca: 'sonrisa', peinado: 'ninguno', gorro: 'ninguno', cuerpo: 'barriga', brazos: 'arriba', pecho: 'barriga', espalda: 'nada' } },
  { valor: 'dino', etiqueta: 'Dinosaurio', tema: 'Fantasía', piezas: { cabeza: 'ancha', orejas: 'cresta', ojos: 'grandes', nariz: 'ninguna', boca: 'colmillos', peinado: 'ninguno', gorro: 'ninguno', cuerpo: 'barriga', brazos: 'arriba', pecho: 'barriga', espalda: 'cola' } },
  { valor: 'astronauta', etiqueta: 'Astronauta', tema: 'Personas', piezas: { cabeza: 'redonda', orejas: 'ninguna', ojos: 'brillantes', nariz: 'ninguna', boca: 'risa', peinado: 'ninguno', gorro: 'casco', cuerpo: 'normal', brazos: 'saludo', pecho: 'panel', espalda: 'mochila' } },
  { valor: 'mago', etiqueta: 'Mago', tema: 'Personas', piezas: { cabeza: 'alargada', orejas: 'ninguna', ojos: 'gafas', nariz: 'bolita', boca: 'sonrisa', peinado: 'largo', gorro: 'mago', cuerpo: 'vestido', brazos: 'sujeta', pecho: 'nada', espalda: 'nada' }, icono: 'estrella' },
  { valor: 'hada', etiqueta: 'Hada', tema: 'Fantasía', piezas: { cabeza: 'redonda', orejas: 'ninguna', ojos: 'felices', nariz: 'ninguna', boca: 'sonrisa', peinado: 'coletas', gorro: 'corona', cuerpo: 'vestido', brazos: 'arriba', pecho: 'botones', espalda: 'alas' } },
  { valor: 'monstruo', etiqueta: 'Monstruo', tema: 'Fantasía', piezas: { cabeza: 'ancha', orejas: 'cuernos', ojos: 'ciclope', nariz: 'ninguna', boca: 'colmillos', peinado: 'ninguno', gorro: 'ninguno', cuerpo: 'barriga', brazos: 'arriba', pecho: 'barriga', espalda: 'cola' } },
  { valor: 'marciano', etiqueta: 'Marciano', tema: 'Fantasía', piezas: { cabeza: 'marciana', orejas: 'antenas', ojos: 'brillantes', nariz: 'ninguna', boca: 'sorpresa', peinado: 'ninguno', gorro: 'ninguno', cuerpo: 'normal', brazos: 'saludo', pecho: 'botones', espalda: 'nada' } },
  { valor: 'perro', etiqueta: 'Perro', tema: 'Animales', piezas: { cabeza: 'redonda', orejas: 'perro', ojos: 'brillantes', nariz: 'hocico', boca: 'sonrisa', peinado: 'ninguno', gorro: 'ninguno', cuerpo: 'normal', brazos: 'saludo', pecho: 'barriga', espalda: 'cola' } },
  { valor: 'leon', etiqueta: 'León', tema: 'Animales', piezas: { cabeza: 'redonda', orejas: 'leon', ojos: 'felices', nariz: 'hocico', boca: 'sonrisa', peinado: 'ninguno', gorro: 'ninguno', cuerpo: 'normal', brazos: 'arriba', pecho: 'barriga', espalda: 'cola' } },
  { valor: 'reno', etiqueta: 'Reno', tema: 'Animales', piezas: { cabeza: 'redonda', orejas: 'reno', ojos: 'brillantes', nariz: 'payaso', boca: 'sonrisa', peinado: 'ninguno', gorro: 'ninguno', cuerpo: 'barriga', brazos: 'saludo', pecho: 'barriga', espalda: 'nada' } },
  { valor: 'cerdito', etiqueta: 'Cerdito', tema: 'Animales', piezas: { cabeza: 'ancha', orejas: 'oso', ojos: 'felices', nariz: 'cerdo', boca: 'sonrisa', peinado: 'ninguno', gorro: 'ninguno', cuerpo: 'barriga', brazos: 'jarras', pecho: 'nada', espalda: 'cola' } },
  { valor: 'tortuga', etiqueta: 'Tortuga', tema: 'Animales', piezas: { cabeza: 'redonda', orejas: 'ninguna', ojos: 'grandes', nariz: 'ninguna', boca: 'sonrisa', peinado: 'ninguno', gorro: 'ninguno', cuerpo: 'barriga', brazos: 'saludo', pecho: 'barriga', espalda: 'caparazon' } },
  { valor: 'pinguino', etiqueta: 'Pingüino', tema: 'Animales', piezas: { cabeza: 'redonda', orejas: 'ninguna', ojos: 'brillantes', nariz: 'pico', boca: 'ninguna', peinado: 'ninguno', gorro: 'lana', cuerpo: 'barriga', brazos: 'abajo', pecho: 'barriga', espalda: 'nada' } },
  { valor: 'unicornio', etiqueta: 'Unicornio', tema: 'Fantasía', piezas: { cabeza: 'redonda', orejas: 'unicornio', ojos: 'dormidos', nariz: 'ninguna', boca: 'sonrisa', peinado: 'largo', gorro: 'ninguno', cuerpo: 'barriga', brazos: 'arriba', pecho: 'dibujo', espalda: 'cola' }, icono: 'arcoiris' },
  { valor: 'dragon', etiqueta: 'Dragón', tema: 'Fantasía', piezas: { cabeza: 'ancha', orejas: 'cuernos', ojos: 'enfadados', nariz: 'ninguna', boca: 'colmillos', peinado: 'ninguno', gorro: 'ninguno', cuerpo: 'barriga', brazos: 'arriba', pecho: 'barriga', espalda: 'alas' } },
  { valor: 'pirata', etiqueta: 'Pirata', tema: 'Personas', piezas: { cabeza: 'redonda', orejas: 'persona', ojos: 'parche', nariz: 'bigote', boca: 'sonrisa', peinado: 'ninguno', gorro: 'pirata', cuerpo: 'pantalon', brazos: 'jarras', pecho: 'rayas', espalda: 'nada' } },
  { valor: 'ninja', etiqueta: 'Ninja', tema: 'Personas', piezas: { cabeza: 'redonda', orejas: 'ninguna', ojos: 'enfadados', nariz: 'ninguna', boca: 'ninguna', peinado: 'ninguno', gorro: 'ninja', cuerpo: 'pantalon', brazos: 'arriba', pecho: 'dibujo', espalda: 'nada' }, icono: 'estrella' },
  { valor: 'cocina', etiqueta: 'Cocina', tema: 'Personas', piezas: { cabeza: 'redonda', orejas: 'persona', ojos: 'guino', nariz: 'bigote', boca: 'sonrisa', peinado: 'corto', gorro: 'chef', cuerpo: 'normal', brazos: 'sujeta', pecho: 'nada', espalda: 'nada' }, icono: 'magdalena' },
  { valor: 'vaquero', etiqueta: 'Vaquero', tema: 'Personas', piezas: { cabeza: 'alargada', orejas: 'persona', ojos: 'felices', nariz: 'bolita', boca: 'sonrisa', peinado: 'corto', gorro: 'vaquero', cuerpo: 'pantalon', brazos: 'jarras', pecho: 'dibujo', espalda: 'nada' }, icono: 'estrella' },
  { valor: 'vikingo', etiqueta: 'Vikingo', tema: 'Personas', piezas: { cabeza: 'ancha', orejas: 'ninguna', ojos: 'enfadados', nariz: 'bolita', boca: 'barba', peinado: 'trenzas', gorro: 'vikingo', cuerpo: 'pantalon', brazos: 'jarras', pecho: 'nada', espalda: 'capa' } },
  { valor: 'musica', etiqueta: 'Músico', tema: 'Personas', piezas: { cabeza: 'redonda', orejas: 'persona', ojos: 'sol', nariz: 'ninguna', boca: 'risa', peinado: 'afro', gorro: 'auriculares', cuerpo: 'normal', brazos: 'saludo', pecho: 'dibujo', espalda: 'nada' }, icono: 'nota' },
  { valor: 'fantasma', etiqueta: 'Fantasma', tema: 'Fantasía', piezas: { cabeza: 'redonda', orejas: 'ninguna', ojos: 'grandes', nariz: 'ninguna', boca: 'sorpresa', peinado: 'ninguno', gorro: 'ninguno', cuerpo: 'fantasma', brazos: 'arriba', pecho: 'nada', espalda: 'nada' } },
  { valor: 'esqueleto', etiqueta: 'Esqueleto', tema: 'Fantasía', piezas: { cabeza: 'alargada', orejas: 'ninguna', ojos: 'brillantes', nariz: 'ninguna', boca: 'rejilla', peinado: 'ninguno', gorro: 'ninguno', cuerpo: 'normal', brazos: 'abajo', pecho: 'huesos', espalda: 'nada' } },
  { valor: 'papanoel', etiqueta: 'Papá Noel', tema: 'Navidad', piezas: { cabeza: 'redonda', orejas: 'ninguna', ojos: 'felices', nariz: 'bolita', boca: 'barba', peinado: 'ninguno', gorro: 'navidad', cuerpo: 'barriga', brazos: 'sujeta', pecho: 'nada', espalda: 'nada' }, icono: 'regalo' },
  { valor: 'elfo', etiqueta: 'Elfo', tema: 'Navidad', piezas: { cabeza: 'redonda', orejas: 'elfo', ojos: 'guino', nariz: 'bolita', boca: 'dientes', peinado: 'ninguno', gorro: 'navidad', cuerpo: 'pantalon', brazos: 'saludo', pecho: 'botones', espalda: 'nada' } },
  { valor: 'nieve', etiqueta: 'Muñeco de nieve', tema: 'Navidad', piezas: { cabeza: 'redonda', orejas: 'ninguna', ojos: 'brillantes', nariz: 'zanahoria', boca: 'sonrisa', peinado: 'ninguno', gorro: 'chistera', cuerpo: 'barriga', brazos: 'abajo', pecho: 'botones', espalda: 'nada' } },
] as const satisfies readonly { valor: string; etiqueta: string; tema: string; piezas: PiezasMuneco; icono?: Icono }[];
export type Personaje = (typeof PERSONAJES)[number]['valor'];
