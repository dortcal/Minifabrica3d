// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Plantilla piloto: llavero personalizado con anilla. */
import type { Forma, Icono } from '../../motor/kit';
import type { FuenteId } from '../../motor/fuentes';
import { ajustarDibujo, componerCara, OPCION_LIBRE, rangosDibujoLibre, terminarCara, zonaUtil, ajustesImagen, campoImagen, RANGO_NIVEL_IMAGEN, VALORES_IMAGEN, type ConImagen, type OpcionesCara, type PosicionIcono } from '../comun';
import { ajustarProporcion } from '../proporciones';
import { OPCIONES_ACABADO, OPCIONES_FORMA, OPCIONES_FUENTE, OPCIONES_ICONO, type Plantilla } from '../tipos';

export interface ParamsLlavero extends ConImagen {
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
  diametroAgujero: number;
  posicionAnilla: LadoAnilla;
}

/** Lado de la base en el que sale la lengüeta con el agujero de la anilla. */
export type LadoAnilla = 'izquierda' | 'derecha' | 'arriba' | 'abajo';

/** Dirección (x, y) hacia la que sale la anilla en cada lado. */
const DIRECCION_ANILLA: Record<LadoAnilla, readonly [number, number]> = {
  izquierda: [-1, 0], derecha: [1, 0], arriba: [0, 1], abajo: [0, -1],
};

/** Material mínimo alrededor del agujero de la anilla (mm). */
export const ANILLO_MINIMO = 2.5;

const zonaLlavero = (p: ParamsLlavero) => zonaUtil(p.forma, p.ancho, p.alto);

export const llavero: Plantilla<ParamsLlavero> = {
  id: 'llavero',
  version: 1,
  nombre: 'Mi llavero',
  nombreCorto: 'Llavero',
  descripcion: 'Un llavero con tu nombre y un agujero para la anilla.',
  valoresIniciales: {
    forma: 'rectangulo', ancho: 60, alto: 22, grosor: 3,
    texto: 'LUCÍA', fuente: 'redonda', alturaLetra: 10,
    acabado: 'relieve', alturaRelieve: 1.2,
    icono: 'ninguno', posicionIcono: 'izquierda', iconoX: -20, iconoY: 0, tamanoIcono: 10, ...VALORES_IMAGEN,
    diametroAgujero: 5, posicionAnilla: 'izquierda',
  },
  campos: [
    { clave: 'forma', tipo: 'opcion', etiqueta: 'Forma', opciones: OPCIONES_FORMA, grupo: 'forma' },
    { clave: 'texto', tipo: 'texto', etiqueta: 'Tu nombre o palabra', maxLongitud: 16, grupo: 'texto' },
    { clave: 'fuente', tipo: 'opcion', etiqueta: 'Tipo de letra', opciones: OPCIONES_FUENTE, grupo: 'texto' },
    { clave: 'alturaLetra', tipo: 'numero', etiqueta: 'Tamaño de las letras', unidad: 'mm', paso: 0.5, grupo: 'texto' },
    { clave: 'icono', tipo: 'opcion', etiqueta: 'Dibujo', opciones: OPCIONES_ICONO, grupo: 'decoracion' },
    campoImagen<ParamsLlavero>(),
    { clave: 'posicionIcono', tipo: 'opcion', etiqueta: 'Dónde va el dibujo', opciones: [
      { valor: 'izquierda', etiqueta: 'Izquierda' }, { valor: 'derecha', etiqueta: 'Derecha' }, { valor: 'arriba', etiqueta: 'Arriba' }, OPCION_LIBRE],
      grupo: 'decoracion', visible: (p) => p.icono !== 'ninguno' },
    { clave: 'iconoX', claveY: 'iconoY', tipo: 'colocar', etiqueta: 'Mueve el dibujo', grupo: 'decoracion',
      activar: { clave: 'posicionIcono', valor: 'libre' }, visible: (p) => p.icono !== 'ninguno' },
    { clave: 'tamanoIcono', tipo: 'numero', etiqueta: 'Tamaño del dibujo', unidad: 'mm', paso: 1, grupo: 'decoracion',
      visible: (p) => p.icono !== 'ninguno' && p.posicionIcono === 'libre' },
    { clave: 'ancho', tipo: 'numero', etiqueta: 'Largo', unidad: 'mm', paso: 1, grupo: 'medidas' },
    { clave: 'alto', tipo: 'numero', etiqueta: 'Alto', unidad: 'mm', paso: 1, grupo: 'medidas' },
    { clave: 'grosor', tipo: 'numero', etiqueta: 'Grosor', unidad: 'mm', paso: 0.2, grupo: 'medidas' },
    { clave: 'diametroAgujero', tipo: 'numero', etiqueta: 'Agujero de la anilla', unidad: 'mm', paso: 0.5, grupo: 'medidas' },
    { clave: 'posicionAnilla', tipo: 'opcion', etiqueta: 'Dónde va la anilla', opciones: [
      { valor: 'izquierda', etiqueta: 'Izquierda' }, { valor: 'derecha', etiqueta: 'Derecha' },
      { valor: 'arriba', etiqueta: 'Arriba' }, { valor: 'abajo', etiqueta: 'Abajo' }], grupo: 'medidas', recolocarVista: true },
    { clave: 'acabado', tipo: 'opcion', etiqueta: 'Letras', opciones: OPCIONES_ACABADO, grupo: 'acabado' },
    { clave: 'alturaRelieve', tipo: 'numero', etiqueta: 'Profundidad de las letras', unidad: 'mm', paso: 0.2, grupo: 'acabado' },
  ],
  rangos: (p) => ({
    ancho: { min: 30, max: 90 },
    alto: { min: 15, max: 50 },
    grosor: { min: p.acabado === 'grabado' ? 2.4 : 2, max: 6 },
    alturaLetra: { min: 5, max: Math.max(5, Math.round(p.alto * 0.8)) },
    alturaRelieve: { min: 0.6, max: p.acabado === 'grabado' ? Math.max(0.6, p.grosor - 1.2) : 3 },
    diametroAgujero: { min: 3, max: 8 },
    ...rangosDibujoLibre(p.ancho, p.alto, p.tamanoIcono),
    nivelImagen: RANGO_NIVEL_IMAGEN,
  }),
  alCambiar: (clave, p, anterior, efectivos) => {
    const medidas = ajustarProporcion(clave, p, anterior, llavero.valoresIniciales);
    return { ...medidas, ...ajustarDibujo(clave, { ...p, ...medidas }, anterior, zonaLlavero, efectivos) };
  },
  fuentesNecesarias: (p) => [p.fuente],
  build(p, { kit, fuente }) {
    let contorno = kit.formaBase(p.forma, p.ancho, p.alto);

    // Lengüeta con el agujero: un círculo unido a la base mediante un puente que llega al centro,
    // así queda siempre unida sea cual sea la forma.
    const radioAgujero = p.diametroAgujero / 2;
    const radioLengueta = radioAgujero + ANILLO_MINIMO;
    const [dx, dy] = DIRECCION_ANILLA[p.posicionAnilla] ?? DIRECCION_ANILLA.izquierda;
    const horizontal = dx !== 0;
    const distancia = (horizontal ? p.ancho : p.alto) / 2 + radioAgujero + 0.5;
    const [hx, hy] = [dx * distancia, dy * distancia];
    // El puente va del centro de la base al centro del agujero (rectángulo de ancho 2·radioLengueta).
    const puente = horizontal
      ? kit.CS.square([distancia, 2 * radioLengueta], false).translate([dx < 0 ? -distancia : 0, -radioLengueta])
      : kit.CS.square([2 * radioLengueta, distancia], false).translate([-radioLengueta, dy < 0 ? -distancia : 0]);
    contorno = kit.CS.union([contorno, puente, kit.circulo(radioLengueta, hx, hy)]);

    let solido = kit.extruir(contorno, p.grosor);
    solido = kit.agujero(solido, p.diametroAgujero, hx, hy);

    const opcionesCara: OpcionesCara = {
      zona: zonaLlavero(p), fuente: fuente(p.fuente), texto: p.texto,
      alturaLetra: p.alturaLetra, icono: p.icono, posicionIcono: p.posicionIcono,
      libre: { x: p.iconoX, y: p.iconoY, tamano: p.tamanoIcono }, imagen: ajustesImagen(p),
    };
    const cara = componerCara(kit, opcionesCara);
    // La decoración nunca puede salirse de la base (quedaría en el aire) ni pisar la anilla.
    const t = terminarCara(kit, cara, opcionesCara, {
      permitida: kit.formaBase(p.forma, p.ancho, p.alto).offset(-1, 'Round'),
      agujeros: [kit.circulo(radioLengueta + 0.5, hx, hy)],
      silueta: contorno.subtract(kit.circulo(radioAgujero, hx, hy)),
    });
    solido = p.acabado === 'relieve'
      ? kit.relieve(solido, t.decoracion, p.grosor, p.alturaRelieve)
      : kit.grabado(solido, t.decoracion, p.grosor, p.alturaRelieve);

    return { solido, detalles: t.detalles, avisos: t.avisos, plano: t.plano, efectivos: t.efectivos };
  },
};
