// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Piezas de los muñecos (datos puros, sin WASM): lo usan el motor, la plantilla y la interfaz.
 * Añadir una pieza = añadirla aquí, construirla en su archivo y volver a hacer las muestras
 * (`npm run muestras`).
 */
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
] as const;
export const OJOS = [
  { valor: 'brillantes', etiqueta: 'Brillantes' }, { valor: 'grandes', etiqueta: 'Grandes' }, { valor: 'felices', etiqueta: 'Felices' },
  { valor: 'gafas', etiqueta: 'Gafas' }, { valor: 'guino', etiqueta: 'Guiño' }, { valor: 'robot', etiqueta: 'Robot' },
  { valor: 'ciclope', etiqueta: 'Un solo ojo' }, { valor: 'enfadados', etiqueta: 'Enfadados' },
] as const;
export const NARICES = [
  { valor: 'ninguna', etiqueta: 'Sin nariz' }, { valor: 'bolita', etiqueta: 'Bolita' }, { valor: 'hocico', etiqueta: 'Hocico' },
  { valor: 'gato', etiqueta: 'Bigotes' }, { valor: 'pico', etiqueta: 'Pico' },
] as const;
export const BOCAS = [
  { valor: 'sonrisa', etiqueta: 'Sonrisa' }, { valor: 'risa', etiqueta: 'Risa' }, { valor: 'sorpresa', etiqueta: 'Sorpresa' },
  { valor: 'colmillos', etiqueta: 'Colmillos' }, { valor: 'rejilla', etiqueta: 'Robot' }, { valor: 'ninguna', etiqueta: 'Sin boca' },
] as const;
export const PEINADOS = [
  { valor: 'ninguno', etiqueta: 'Sin pelo' }, { valor: 'corto', etiqueta: 'Corto' }, { valor: 'pincho', etiqueta: 'De punta' },
  { valor: 'rizado', etiqueta: 'Rizado' }, { valor: 'largo', etiqueta: 'Largo' }, { valor: 'coletas', etiqueta: 'Coletas' },
  { valor: 'mono', etiqueta: 'Moño' }, { valor: 'cresta', etiqueta: 'Cresta' },
] as const;
export const GORROS = [
  { valor: 'ninguno', etiqueta: 'Nada' }, { valor: 'gorra', etiqueta: 'Gorra al revés' }, { valor: 'corona', etiqueta: 'Corona' },
  { valor: 'mago', etiqueta: 'Mago' }, { valor: 'chistera', etiqueta: 'Chistera' }, { valor: 'casco', etiqueta: 'Astronauta' },
  { valor: 'vikingo', etiqueta: 'Vikingo' }, { valor: 'navidad', etiqueta: 'Navidad' }, { valor: 'birrete', etiqueta: 'Graduación' },
  { valor: 'lazo', etiqueta: 'Lazo' },
] as const;
export const CUERPOS = [
  { valor: 'normal', etiqueta: 'Normal' }, { valor: 'barriga', etiqueta: 'Barrigón' }, { valor: 'vestido', etiqueta: 'Túnica o vestido' },
  { valor: 'robot', etiqueta: 'Robot' },
] as const;
export const BRAZOS = [
  { valor: 'abajo', etiqueta: 'Tranquilo' }, { valor: 'saludo', etiqueta: '¡Hola!' }, { valor: 'arriba', etiqueta: '¡Bien!' },
  { valor: 'sujeta', etiqueta: 'Sujeta algo' },
] as const;
export const PECHOS = [
  { valor: 'nada', etiqueta: 'Nada' }, { valor: 'letra', etiqueta: 'Letra o número' }, { valor: 'botones', etiqueta: 'Botones' },
  { valor: 'barriga', etiqueta: 'Barriga' }, { valor: 'dibujo', etiqueta: 'Un dibujo' }, { valor: 'panel', etiqueta: 'Mandos' },
] as const;
export const ESPALDAS = [
  { valor: 'nada', etiqueta: 'Nada' }, { valor: 'capa', etiqueta: 'Capa' }, { valor: 'alas', etiqueta: 'Alas' },
  { valor: 'mochila', etiqueta: 'Mochila' }, { valor: 'cola', etiqueta: 'Cola' },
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

/** Personajes para empezar: cada uno es una combinación de piezas que luego se puede cambiar. */
export const PERSONAJES = [
  { valor: 'peque', etiqueta: 'Peque', piezas: { cabeza: 'redonda', orejas: 'persona', ojos: 'brillantes', nariz: 'bolita', boca: 'sonrisa', peinado: 'corto', gorro: 'ninguno', cuerpo: 'normal', brazos: 'saludo', pecho: 'letra', espalda: 'mochila' } },
  { valor: 'heroina', etiqueta: 'Superhéroe', piezas: { cabeza: 'redonda', orejas: 'ninguna', ojos: 'enfadados', nariz: 'ninguna', boca: 'sonrisa', peinado: 'pincho', gorro: 'ninguno', cuerpo: 'normal', brazos: 'arriba', pecho: 'dibujo', espalda: 'capa' } },
  { valor: 'robot', etiqueta: 'Robot', piezas: { cabeza: 'cuadrada', orejas: 'tornillos', ojos: 'robot', nariz: 'ninguna', boca: 'rejilla', peinado: 'ninguno', gorro: 'ninguno', cuerpo: 'robot', brazos: 'abajo', pecho: 'panel', espalda: 'nada' } },
  { valor: 'gato', etiqueta: 'Gato', piezas: { cabeza: 'ancha', orejas: 'gato', ojos: 'grandes', nariz: 'gato', boca: 'sonrisa', peinado: 'ninguno', gorro: 'ninguno', cuerpo: 'normal', brazos: 'abajo', pecho: 'barriga', espalda: 'cola' } },
  { valor: 'oso', etiqueta: 'Oso', piezas: { cabeza: 'redonda', orejas: 'oso', ojos: 'brillantes', nariz: 'hocico', boca: 'ninguna', peinado: 'ninguno', gorro: 'ninguno', cuerpo: 'barriga', brazos: 'sujeta', pecho: 'nada', espalda: 'nada' } },
  { valor: 'conejo', etiqueta: 'Conejo', piezas: { cabeza: 'redonda', orejas: 'conejo', ojos: 'felices', nariz: 'gato', boca: 'sonrisa', peinado: 'ninguno', gorro: 'ninguno', cuerpo: 'barriga', brazos: 'arriba', pecho: 'barriga', espalda: 'nada' } },
  { valor: 'dino', etiqueta: 'Dinosaurio', piezas: { cabeza: 'ancha', orejas: 'cresta', ojos: 'grandes', nariz: 'ninguna', boca: 'colmillos', peinado: 'ninguno', gorro: 'ninguno', cuerpo: 'barriga', brazos: 'arriba', pecho: 'barriga', espalda: 'cola' } },
  { valor: 'astronauta', etiqueta: 'Astronauta', piezas: { cabeza: 'redonda', orejas: 'ninguna', ojos: 'brillantes', nariz: 'ninguna', boca: 'risa', peinado: 'ninguno', gorro: 'casco', cuerpo: 'normal', brazos: 'saludo', pecho: 'panel', espalda: 'mochila' } },
  { valor: 'mago', etiqueta: 'Mago', piezas: { cabeza: 'alargada', orejas: 'ninguna', ojos: 'gafas', nariz: 'bolita', boca: 'sonrisa', peinado: 'largo', gorro: 'mago', cuerpo: 'vestido', brazos: 'sujeta', pecho: 'nada', espalda: 'nada' } },
  { valor: 'hada', etiqueta: 'Hada', piezas: { cabeza: 'redonda', orejas: 'ninguna', ojos: 'felices', nariz: 'ninguna', boca: 'sonrisa', peinado: 'coletas', gorro: 'corona', cuerpo: 'vestido', brazos: 'arriba', pecho: 'botones', espalda: 'alas' } },
  { valor: 'monstruo', etiqueta: 'Monstruo', piezas: { cabeza: 'ancha', orejas: 'cuernos', ojos: 'ciclope', nariz: 'ninguna', boca: 'colmillos', peinado: 'ninguno', gorro: 'ninguno', cuerpo: 'barriga', brazos: 'arriba', pecho: 'barriga', espalda: 'cola' } },
  { valor: 'marciano', etiqueta: 'Marciano', piezas: { cabeza: 'marciana', orejas: 'antenas', ojos: 'brillantes', nariz: 'ninguna', boca: 'sorpresa', peinado: 'ninguno', gorro: 'ninguno', cuerpo: 'normal', brazos: 'saludo', pecho: 'botones', espalda: 'nada' } },
] as const satisfies readonly { valor: string; etiqueta: string; piezas: PiezasMuneco }[];
export type Personaje = (typeof PERSONAJES)[number]['valor'];
