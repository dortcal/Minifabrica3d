// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Imán para el frigorífico: cara decorada y hueco trasero para un imán de disco comercial. */
import type { Forma, Icono } from '../../motor/kit';
import type { FuenteId } from '../../motor/fuentes';
import { ajustarDibujo, componerCara, OPCION_LIBRE, rangosDibujoLibre, terminarCara, zonaUtil, type OpcionesCara, type PosicionIcono } from '../comun';
import { ajustarProporcion } from '../proporciones';
import { OPCIONES_ACABADO, OPCIONES_FORMA, OPCIONES_FUENTE, OPCIONES_ICONO, type Plantilla } from '../tipos';

/** Imanes de neodimio de disco habituales en el mercado: diámetro × altura (mm). */
export const IMANES = {
  'd10x2': { diametro: 10, altura: 2, etiqueta: 'Disco 10 × 2 mm' },
  'd10x3': { diametro: 10, altura: 3, etiqueta: 'Disco 10 × 3 mm' },
  'd12x3': { diametro: 12, altura: 3, etiqueta: 'Disco 12 × 3 mm' },
  'd15x3': { diametro: 15, altura: 3, etiqueta: 'Disco 15 × 3 mm' },
} as const;
export type ImanId = keyof typeof IMANES;

/** Holgura vertical extra para que el imán no sobresalga (mm). */
export const HOLGURA_PROFUNDIDAD = 0.2;
/** Material mínimo que queda por encima del hueco del imán (mm). */
export const SUELO_MINIMO = 1.2;

export interface ParamsIman {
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
    forma: 'circulo', ancho: 50, alto: 50, grosor: 4.5,
    texto: '¡Hola!', fuente: 'redonda', alturaLetra: 10,
    acabado: 'relieve', alturaRelieve: 1.2,
    icono: 'ninguno', posicionIcono: 'arriba', iconoX: 0, iconoY: 10, tamanoIcono: 14,
    iman: 'd10x2', holgura: 0.3,
  },
  campos: [
    { clave: 'forma', tipo: 'opcion', etiqueta: 'Forma', opciones: OPCIONES_FORMA, grupo: 'forma' },
    { clave: 'texto', tipo: 'texto', etiqueta: 'Nombre, inicial o mensaje', maxLongitud: 24, multilinea: true, grupo: 'texto' },
    { clave: 'fuente', tipo: 'opcion', etiqueta: 'Tipo de letra', opciones: OPCIONES_FUENTE, grupo: 'texto' },
    { clave: 'alturaLetra', tipo: 'numero', etiqueta: 'Tamaño de las letras', unidad: 'mm', paso: 0.5, grupo: 'texto' },
    { clave: 'icono', tipo: 'opcion', etiqueta: 'Dibujo', opciones: OPCIONES_ICONO, grupo: 'decoracion' },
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
    { clave: 'iman', tipo: 'opcion', etiqueta: 'Imán que vas a usar', grupo: 'iman',
      opciones: Object.entries(IMANES).map(([valor, i]) => ({ valor, etiqueta: i.etiqueta })) },
    { clave: 'holgura', tipo: 'numero', etiqueta: 'Holgura del hueco', unidad: 'mm', paso: 0.05, grupo: 'iman' },
    { clave: 'acabado', tipo: 'opcion', etiqueta: 'Letras', opciones: OPCIONES_ACABADO, grupo: 'acabado' },
    { clave: 'alturaRelieve', tipo: 'numero', etiqueta: 'Profundidad de las letras', unidad: 'mm', paso: 0.2, grupo: 'acabado' },
  ],
  rangos: (p) => {
    const minLado = IMANES[p.iman].diametro + 2 * p.holgura + 12;
    return {
      ancho: { min: Math.ceil(minLado), max: 100 },
      alto: { min: Math.ceil(minLado), max: 100 },
      grosor: { min: Math.ceil(grosorMinimoIman(p) * 10) / 10, max: 10 },
      alturaLetra: { min: 5, max: Math.max(5, Math.round(Math.min(p.ancho, p.alto) * 0.6)) },
      alturaRelieve: { min: 0.6, max: 3 },
      holgura: { min: 0.1, max: 0.6 },
      ...rangosDibujoLibre(p.ancho, p.alto, p.tamanoIcono),
    };
  },
  alCambiar: (clave, p, anterior, efectivos) => {
    const medidas = ajustarProporcion(clave, p, anterior, iman.valoresIniciales);
    return { ...medidas, ...ajustarDibujo(clave, { ...p, ...medidas }, anterior, zonaIman, efectivos) };
  },
  fuentesNecesarias: (p) => [p.fuente],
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
      libre: { x: p.iconoX, y: p.iconoY, tamano: p.tamanoIcono },
    };
    const cara = componerCara(kit, opcionesCara);
    const t = terminarCara(kit, cara, opcionesCara, { permitida: contorno.offset(-1, 'Round'), silueta: contorno });
    solido = p.acabado === 'relieve'
      ? kit.relieve(solido, t.decoracion, p.grosor, p.alturaRelieve)
      : kit.grabado(solido, t.decoracion, p.grosor, p.alturaRelieve);

    // Comprobación: el hueco debe quedar dentro de la base con al menos 2 mm de pared.
    const avisos = [...t.avisos];
    const pared = hueco.offset(2, 'Round').subtract(contorno);
    if (!pared.isEmpty() && pared.area() > 0.01) {
      avisos.push({ codigo: 'IMAN_PARED', gravedad: 'bloqueo',
        mensaje: 'El imán no cabe bien dentro de esta forma. Hazla más grande o elige un imán más pequeño.' });
    }
    return { solido, detalles: t.detalles, avisos, plano: t.plano, efectivos: t.efectivos };
  },
};
