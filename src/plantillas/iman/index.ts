// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Imán para el frigorífico: cara decorada y hueco trasero para un imán de disco comercial. */
import type { Forma, Icono } from '../../motor/kit';
import { PROPORCION_NATURAL } from '../../motor/formas';
import type { FuenteId } from '../../motor/fuentes';
import { ajustarDibujo, componerCara, OPCION_LIBRE, rangosDibujoLibre, terminarCara, zonaUtil, ajustesImagen, campoImagen, RANGO_NIVEL_IMAGEN, VALORES_IMAGEN, type ConImagen, type OpcionesCara, type PosicionIcono } from '../comun';
import { ajustarProporcion } from '../proporciones';
import { OPCIONES_ACABADO, OPCIONES_FORMA, OPCIONES_FUENTE, OPCIONES_ICONO, type Plantilla } from '../tipos';

/** Imanes de neodimio de disco habituales en el mercado: diámetro × altura (mm). */
export const IMANES = {
  'd5x2': { diametro: 5, altura: 2, etiqueta: 'Disco 5 × 2 mm' },
  'd5x3': { diametro: 5, altura: 3, etiqueta: 'Disco 5 × 3 mm' },
  'd8x2': { diametro: 8, altura: 2, etiqueta: 'Disco 8 × 2 mm' },
  'd8x3': { diametro: 8, altura: 3, etiqueta: 'Disco 8 × 3 mm' },
  'd10x2': { diametro: 10, altura: 2, etiqueta: 'Disco 10 × 2 mm' },
  'd10x3': { diametro: 10, altura: 3, etiqueta: 'Disco 10 × 3 mm' },
  'd12x3': { diametro: 12, altura: 3, etiqueta: 'Disco 12 × 3 mm' },
  'd15x3': { diametro: 15, altura: 3, etiqueta: 'Disco 15 × 3 mm' },
  'd20x3': { diametro: 20, altura: 3, etiqueta: 'Disco 20 × 3 mm' },
  'd25x3': { diametro: 25, altura: 3, etiqueta: 'Disco 25 × 3 mm' },
  'd25x5': { diametro: 25, altura: 5, etiqueta: 'Disco 25 × 5 mm' },
} as const;
export type ImanId = keyof typeof IMANES;

/** Imán por defecto: disco de neodimio de 10 × 3 mm (elegido por el autor): muy común, barato y suficiente para la pieza. */
export const IMAN_POR_DEFECTO: ImanId = 'd10x3';
/** Holgura del hueco por cada lado (mm): el imán entra sin forzar; se fija con pegamento epoxi (ADR-25). */
export const HOLGURA_IMAN = 0.3;
/** Grosor de partida: con los imanes de 3 mm (hueco de 3,2 mm) deja 1,8 mm de material encima. Con imanes más altos sube solo. */
export const GROSOR_IMAN = 5;
/** Material mínimo alrededor del hueco, visto desde atrás (mm). */
export const PARED_IMAN = 2;

/**
 * Radio del mayor círculo centrado que cabe en cada forma, como fracción de su lado menor
 * (medido sobre las formas en su proporción natural, con un pequeño margen; una prueba lo comprueba).
 * Sirve para que la pieza crezca sola hasta que el hueco del imán quepa con su pared.
 */
export const RADIO_CENTRO: Record<Forma, number> = {
  rectangulo: 0.49, capsula: 0.49, circulo: 0.49, corazon: 0.26, estrella: 0.25,
  hexagono: 0.49, escudo: 0.46, nube: 0.47, camiseta: 0.3,
  triangulo: 0.26, ovalo: 0.49, casa: 0.355,
  octogono: 0.49, flor: 0.42, bocadillo: 0.26, etiqueta: 0.49, entrada: 0.49, mando: 0.27,
  manzana: 0.29, fantasma: 0.49, gato: 0.34, oso: 0.35, pez: 0.33, hueso: 0.31,
  cinta: 0.3, explosion: 0.37, corona: 0.27, diamante: 0.34, trebol: 0.33, sol: 0.35, seta: 0.27,
  libro: 0.4, mochila: 0.39, magdalena: 0.39, coche: 0.31, autobus: 0.32, cohete: 0.28, conejo: 0.23,
  perro: 0.46, rana: 0.32, ballena: 0.28, mariposa: 0.21, tortuga: 0.28, dinosaurio: 0.22,
};

/** Lado menor necesario para que quepa el hueco del imán con su pared, en una forma (mm). */
export function ladoMinimoIman(forma: Forma, imanId: ImanId, holgura: number): number {
  return (IMANES[imanId].diametro / 2 + holgura + PARED_IMAN) / RADIO_CENTRO[forma];
}

/** Holgura vertical extra para que el imán no sobresalga (mm). */
export const HOLGURA_PROFUNDIDAD = 0.2;
/** Material mínimo que queda por encima del hueco del imán (mm). */
export const SUELO_MINIMO = 1.2;

export interface ParamsIman extends ConImagen {
  forma: Forma;
  ancho: number;
  alto: number;
  grosor: number;
  texto: string;
  fuente: FuenteId;
  alturaLetra: number;
  acabado: 'relieve' | 'grabado';
  alturaRelieve: number;
  icono: Icono;
  posicionIcono: PosicionIcono;
  /** Centro y tamaño del dibujo cuando se coloca a mano («Donde yo quiera»), en mm. */
  iconoX: number;
  iconoY: number;
  tamanoIcono: number;
  iman: ImanId;
  holgura: number;
}

export function profundidadHueco(p: ParamsIman): number {
  return IMANES[p.iman].altura + HOLGURA_PROFUNDIDAD;
}

export function grosorMinimoIman(p: ParamsIman): number {
  return profundidadHueco(p) + SUELO_MINIMO + (p.acabado === 'grabado' ? p.alturaRelieve : 0);
}

const zonaIman = (p: ParamsIman) => zonaUtil(p.forma, p.ancho, p.alto);

export const iman: Plantilla<ParamsIman> = {
  id: 'iman',
  version: 1,
  nombre: 'Mi imán para la nevera',
  nombreCorto: 'Imán',
  descripcion: 'Un imán decorado con un hueco por detrás para pegar un imán pequeño.',
  valoresIniciales: {
    forma: 'circulo', ancho: 50, alto: 50, grosor: GROSOR_IMAN,
    texto: '¡Hola!', fuente: 'redonda', alturaLetra: 10,
    acabado: 'relieve', alturaRelieve: 1.2,
    icono: 'ninguno', posicionIcono: 'arriba', iconoX: 0, iconoY: 10, tamanoIcono: 14, ...VALORES_IMAGEN,
    iman: IMAN_POR_DEFECTO, holgura: HOLGURA_IMAN,
  },
  campos: [
    { clave: 'forma', tipo: 'opcion', etiqueta: 'Forma', opciones: OPCIONES_FORMA, grupo: 'forma' },
    { clave: 'texto', tipo: 'texto', etiqueta: 'Nombre, inicial o mensaje', maxLongitud: 24, multilinea: true, grupo: 'texto' },
    { clave: 'fuente', tipo: 'opcion', etiqueta: 'Tipo de letra', opciones: OPCIONES_FUENTE, grupo: 'texto' },
    { clave: 'alturaLetra', tipo: 'numero', etiqueta: 'Tamaño de las letras', unidad: 'mm', paso: 0.5, grupo: 'texto' },
    { clave: 'icono', tipo: 'opcion', etiqueta: 'Dibujo', opciones: OPCIONES_ICONO, grupo: 'decoracion' },
    campoImagen<ParamsIman>(),
    { clave: 'posicionIcono', tipo: 'opcion', etiqueta: 'Dónde va el dibujo', opciones: [
      { valor: 'arriba', etiqueta: 'Arriba' }, { valor: 'izquierda', etiqueta: 'Izquierda' }, { valor: 'derecha', etiqueta: 'Derecha' }, OPCION_LIBRE],
      grupo: 'decoracion', visible: (p) => p.icono !== 'ninguno' },
    { clave: 'iconoX', claveY: 'iconoY', tipo: 'colocar', etiqueta: 'Mueve el dibujo', grupo: 'decoracion',
      activar: { clave: 'posicionIcono', valor: 'libre' }, visible: (p) => p.icono !== 'ninguno' },
    { clave: 'tamanoIcono', tipo: 'numero', etiqueta: 'Tamaño del dibujo', unidad: 'mm', paso: 1, grupo: 'decoracion',
      visible: (p) => p.icono !== 'ninguno' && p.posicionIcono === 'libre' },
    { clave: 'ancho', tipo: 'numero', etiqueta: 'Ancho', unidad: 'mm', paso: 1, grupo: 'medidas' },
    { clave: 'alto', tipo: 'numero', etiqueta: 'Alto', unidad: 'mm', paso: 1, grupo: 'medidas' },
    { clave: 'grosor', tipo: 'numero', etiqueta: 'Grosor', unidad: 'mm', paso: 0.2, grupo: 'medidas' },
    { clave: 'iman', tipo: 'opcion', etiqueta: 'Imán de neodimio que vas a usar', grupo: 'iman',
      opciones: Object.entries(IMANES).map(([valor, i]) => ({ valor, etiqueta: i.etiqueta })) },
    { clave: 'holgura', tipo: 'numero', etiqueta: 'Holgura del hueco', unidad: 'mm', paso: 0.05, grupo: 'iman' },
    { clave: 'acabado', tipo: 'opcion', etiqueta: 'Letras', opciones: OPCIONES_ACABADO, grupo: 'acabado' },
    { clave: 'alturaRelieve', tipo: 'numero', etiqueta: 'Profundidad de las letras', unidad: 'mm', paso: 0.2, grupo: 'acabado' },
  ],
  rangos: (p) => {
    // Lado menor que necesita el imán; en las formas que guardan su proporción, el otro lado crece igual.
    const menor = Math.max(IMANES[p.iman].diametro + 2 * p.holgura + 12, ladoMinimoIman(p.forma, p.iman, p.holgura));
    const r = PROPORCION_NATURAL[p.forma];
    const minAncho = r === null ? menor : r >= 1 ? menor * r : menor;
    const minAlto = r === null ? menor : r >= 1 ? menor : menor / r;
    return {
      ancho: { min: Math.min(100, Math.ceil(minAncho)), max: 100 },
      alto: { min: Math.min(100, Math.ceil(minAlto)), max: 100 },
      grosor: { min: Math.ceil(grosorMinimoIman(p) * 10) / 10, max: 10 },
      alturaLetra: { min: 5, max: Math.max(5, Math.round(Math.min(p.ancho, p.alto) * 0.6)) },
      alturaRelieve: { min: 0.6, max: 3 },
      holgura: { min: 0.1, max: 0.6 },
      ...rangosDibujoLibre(p.ancho, p.alto, p.tamanoIcono),
    nivelImagen: RANGO_NIVEL_IMAGEN,
    };
  },
  alCambiar: (clave, p, anterior, efectivos) => {
    const medidas = ajustarProporcion(clave, p, anterior, iman.valoresIniciales);
    return { ...medidas, ...ajustarDibujo(clave, { ...p, ...medidas }, anterior, zonaIman, efectivos) };
  },
  fuentesNecesarias: (p) => [p.fuente],
  piezasCompradas: (p) => [{ tipo: 'iman-disco', diametro: IMANES[p.iman].diametro, grosor: IMANES[p.iman].altura }],
  reglas: (p) => p.forma === 'estrella'
    ? [{ codigo: 'IMAN_FORMA', gravedad: 'info', mensaje: 'En la estrella el hueco del imán va en el centro, que es la parte más ancha.' }]
    : [],
  build(p, { kit, fuente }) {
    const contorno = kit.formaBase(p.forma, p.ancho, p.alto);
    let solido = kit.extruir(contorno, p.grosor);

    // Hueco trasero: SOLO el hueco. El imán es una pieza comprada; el programa no lo fabrica.
    const { diametro } = IMANES[p.iman];
    const hueco = kit.circulo(diametro / 2 + p.holgura);
    solido = kit.alojamientoInferior(solido, hueco, profundidadHueco(p));

    const opcionesCara: OpcionesCara = {
      zona: zonaIman(p), fuente: fuente(p.fuente), texto: p.texto,
      alturaLetra: p.alturaLetra, icono: p.icono, posicionIcono: p.posicionIcono,
      libre: { x: p.iconoX, y: p.iconoY, tamano: p.tamanoIcono }, imagen: ajustesImagen(p),
    };
    const cara = componerCara(kit, opcionesCara);
    const t = terminarCara(kit, cara, opcionesCara, { permitida: contorno.offset(-1, 'Round'), silueta: contorno });
    solido = p.acabado === 'relieve'
      ? kit.relieve(solido, t.decoracion, p.grosor, p.alturaRelieve)
      : kit.grabado(solido, t.decoracion, p.grosor, p.alturaRelieve);

    // Comprobación: el hueco debe quedar dentro de la base con al menos 2 mm de pared.
    const avisos = [...t.avisos];
    const pared = hueco.offset(PARED_IMAN, 'Round').subtract(contorno);
    if (!pared.isEmpty() && pared.area() > 0.01) {
      avisos.push({ codigo: 'IMAN_PARED', gravedad: 'bloqueo',
        mensaje: 'El imán no cabe bien dentro de esta forma. Hazla más grande o elige un imán más pequeño.' });
    }
    return { solido, detalles: t.detalles, avisos, plano: t.plano, efectivos: t.efectivos };
  },
};
