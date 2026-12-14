// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Placa con nombre: para puertas, mesas o mochilas. Admite borde decorativo y formas de fijación. */
import type { Forma, Icono } from '../../motor/kit';
import type { FuenteId } from '../../motor/fuentes';
import { componerCara, zonaUtil, type PosicionIcono } from '../comun';
import { ajustarProporcion } from '../proporciones';
import { OPCIONES_ACABADO, OPCIONES_FORMA, OPCIONES_FUENTE, OPCIONES_ICONO, type Plantilla } from '../tipos';

export interface ParamsPlaca {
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
  borde: boolean;
  fijacion: 'ninguna' | 'tornillos' | 'colgar';
}

const DIAMETRO_TORNILLO = 4;
const DIAMETRO_COLGAR = 5;
const ANCHO_BORDE = 2.5;

export const placa: Plantilla<ParamsPlaca> = {
  id: 'placa',
  version: 1,
  nombre: 'Mi placa con nombre',
  nombreCorto: 'Placa',
  descripcion: 'Una placa con tu nombre para la puerta, la mesa o la mochila.',
  valoresIniciales: {
    forma: 'rectangulo', ancho: 120, alto: 40, grosor: 3.5,
    texto: 'AULA 5ºB', fuente: 'divertida', alturaLetra: 14,
    acabado: 'relieve', alturaRelieve: 1.2,
    icono: 'estrella', posicionIcono: 'izquierda',
    borde: true, fijacion: 'colgar',
  },
  campos: [
    { clave: 'forma', tipo: 'opcion', etiqueta: 'Forma', opciones: OPCIONES_FORMA, grupo: 'forma' },
    { clave: 'texto', tipo: 'texto', etiqueta: 'Texto (puedes usar dos líneas)', maxLongitud: 40, multilinea: true, grupo: 'texto' },
    { clave: 'fuente', tipo: 'opcion', etiqueta: 'Tipo de letra', opciones: OPCIONES_FUENTE, grupo: 'texto' },
    { clave: 'alturaLetra', tipo: 'numero', etiqueta: 'Tamaño de las letras', unidad: 'mm', paso: 0.5, grupo: 'texto' },
    { clave: 'icono', tipo: 'opcion', etiqueta: 'Dibujo', opciones: OPCIONES_ICONO, grupo: 'decoracion' },
    { clave: 'posicionIcono', tipo: 'opcion', etiqueta: 'Dónde va el dibujo', opciones: [
      { valor: 'izquierda', etiqueta: 'Izquierda' }, { valor: 'derecha', etiqueta: 'Derecha' }, { valor: 'arriba', etiqueta: 'Arriba' }], grupo: 'decoracion' },
    { clave: 'borde', tipo: 'interruptor', etiqueta: 'Borde decorativo', grupo: 'decoracion' },
    { clave: 'ancho', tipo: 'numero', etiqueta: 'Ancho', unidad: 'mm', paso: 1, grupo: 'medidas' },
    { clave: 'alto', tipo: 'numero', etiqueta: 'Alto', unidad: 'mm', paso: 1, grupo: 'medidas' },
    { clave: 'grosor', tipo: 'numero', etiqueta: 'Grosor', unidad: 'mm', paso: 0.2, grupo: 'medidas' },
    { clave: 'fijacion', tipo: 'opcion', etiqueta: 'Cómo se sujeta', grupo: 'fijacion', opciones: [
      { valor: 'ninguna', etiqueta: 'Apoyada o pegada' }, { valor: 'tornillos', etiqueta: 'Dos tornillos' }, { valor: 'colgar', etiqueta: 'Para colgar' }] },
    { clave: 'acabado', tipo: 'opcion', etiqueta: 'Letras', opciones: OPCIONES_ACABADO, grupo: 'acabado' },
    { clave: 'alturaRelieve', tipo: 'numero', etiqueta: 'Profundidad de las letras', unidad: 'mm', paso: 0.2, grupo: 'acabado' },
  ],
  rangos: (p) => ({
    ancho: { min: 50, max: 180 },
    alto: { min: 20, max: 120 },
    grosor: { min: p.acabado === 'grabado' ? 3 : 2.4, max: 8 },
    alturaLetra: { min: 6, max: Math.max(6, Math.round(p.alto * 0.7)) },
    alturaRelieve: { min: 0.6, max: p.acabado === 'grabado' ? Math.max(0.6, p.grosor - 1.2) : 3 },
  }),
  alCambiar: (clave, p, anterior) => ajustarProporcion(clave, p, anterior, placa.valoresIniciales),
  fuentesNecesarias: (p) => [p.fuente],
  build(p, { kit, fuente }) {
    let contorno = kit.formaBase(p.forma, p.ancho, p.alto);
    const agujeros: [number, number, number][] = [];
    let zona = zonaUtil(p.forma, p.ancho, p.alto, p.borde ? 2 + 2 * ANCHO_BORDE : 2);

    if (p.fijacion === 'colgar') {
      // Lengüeta superior centrada con un agujero para un cordón o un clavo.
      const r = DIAMETRO_COLGAR / 2 + 3;
      const y = p.alto / 2 + DIAMETRO_COLGAR / 2 + 0.5;
      contorno = kit.CS.union([contorno, kit.circulo(r, 0, y), kit.CS.square([2 * r, y], false).translate([-r, 0])]);
      agujeros.push([DIAMETRO_COLGAR, 0, y]);
    } else if (p.fijacion === 'tornillos') {
      const x = zona.ancho / 2 - DIAMETRO_TORNILLO / 2;
      agujeros.push([DIAMETRO_TORNILLO, -x, zona.cy], [DIAMETRO_TORNILLO, x, zona.cy]);
      zona = { ...zona, ancho: zona.ancho - 2 * (DIAMETRO_TORNILLO + 4) };
    }

    let solido = kit.extruir(contorno, p.grosor);
    for (const [d, x, y] of agujeros) solido = kit.agujero(solido, d, x, y);

    const cara = componerCara(kit, {
      zona, fuente: fuente(p.fuente), texto: p.texto,
      alturaLetra: p.alturaLetra, icono: p.icono, posicionIcono: p.posicionIcono,
    });
    const base = kit.formaBase(p.forma, p.ancho, p.alto);
    let decoracion = kit.CS.union([cara.texto, cara.icono]).intersect(base.offset(-1, 'Round'));
    for (const [d, x, y] of agujeros) decoracion = decoracion.subtract(kit.circulo(d / 2 + 2, x, y));
    solido = p.acabado === 'relieve'
      ? kit.relieve(solido, decoracion, p.grosor, p.alturaRelieve)
      : kit.grabado(solido, decoracion, p.grosor, p.alturaRelieve);

    if (p.borde) {
      let marco = base.subtract(base.offset(-ANCHO_BORDE, 'Round'));
      for (const [d, x, y] of agujeros) marco = marco.subtract(kit.circulo(d / 2 + 1.5, x, y));
      solido = kit.relieve(solido, marco, p.grosor, Math.min(p.alturaRelieve, 1.2));
    }
    return { solido, detalles: [{ nombre: 'texto', perfil: cara.texto }, { nombre: 'dibujo', perfil: cara.icono }], avisos: cara.avisos };
  },
};
