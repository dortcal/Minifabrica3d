// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Fichas y monedas: para juegos de mesa, premios de clase o el carro de la compra. */
import type { Aviso } from '../../motor/tipos';
import { ajustesImagen, RANGO_NIVEL_IMAGEN, VALORES_IMAGEN } from '../comun';
import {
  campoImagenCentro, construirRedonda, grosorMinimo, opcionesContorno, OPCIONES_ADORNO, OPCIONES_ICONO_CENTRO, OPCIONES_ORILLA,
  rangoLetraCurva, siluetaMedalla, type ParamsRedonda,
} from '../redondas';
import { OPCIONES_ACABADO, OPCIONES_FUENTE, type Plantilla } from '../tipos';

export interface ParamsFicha extends ParamsRedonda {
  /** Número o palabra del centro (también da nombre al archivo). */
  texto: string;
  textoArriba: string;
  textoAbajo: string;
  uso: 'juego' | 'carro';
}

/**
 * Ficha para el carro: la moneda de 1 € mide 23,25 × 2,33 mm (Reglamento (CE) n.º 975/98). Se hace
 * un poco más pequeña porque el plástico impreso suele crecer unas décimas y podría atascarse.
 */
export const CARRO = { diametro: 23, grosor: 2.2, profundidad: 0.4 } as const;

const esCarro = (p: ParamsFicha) => p.uso === 'carro';
const redondaDeVerdad = (p: ParamsFicha) => p.contorno === 'circulo' || p.contorno === 'estriado';

export const ficha: Plantilla<ParamsFicha> = {
  id: 'ficha',
  version: 1,
  nombre: 'Mis fichas y monedas',
  nombreCorto: 'Ficha',
  descripcion: 'Fichas para juegos, premios de clase o el carro de la compra.',
  valoresIniciales: {
    contorno: 'estriado', orilla: 'bloques',
    texto: '5', textoArriba: '', textoAbajo: '', fuente: 'redonda', alturaLetra: 4.5,
    centro: 'texto', icono: 'robot', ...VALORES_IMAGEN, adorno: 'ninguno',
    uso: 'juego', diametro: 40, grosor: 3, reves: '', acabado: 'relieve', alturaRelieve: 0.8,
  },
  campos: [
    { clave: 'contorno', tipo: 'opcion', etiqueta: 'Forma', grupo: 'forma',
      opciones: opcionesContorno(['estriado', 'circulo', 'hexagono', 'engranaje', 'roseta', 'sol', 'octogono', 'estrella']) },
    { clave: 'orilla', tipo: 'opcion', etiqueta: 'Borde', opciones: OPCIONES_ORILLA, grupo: 'forma' },
    { clave: 'centro', tipo: 'opcion', etiqueta: '¿Qué va en el centro?', grupo: 'decoracion', opciones: [
      { valor: 'texto', etiqueta: 'Un número o palabra' }, { valor: 'dibujo', etiqueta: 'Un dibujo' }] },
    { clave: 'texto', tipo: 'texto', etiqueta: 'Número o palabra del centro', maxLongitud: 6, grupo: 'decoracion', visible: (p) => p.centro === 'texto' },
    { clave: 'icono', tipo: 'opcion', etiqueta: 'Dibujo', opciones: OPCIONES_ICONO_CENTRO, grupo: 'decoracion', visible: (p) => p.centro === 'dibujo' },
    campoImagenCentro<ParamsFicha>(),
    { clave: 'adorno', tipo: 'opcion', etiqueta: 'Adorno', opciones: OPCIONES_ADORNO, grupo: 'decoracion', visible: (p) => !esCarro(p) },
    { clave: 'textoArriba', tipo: 'texto', etiqueta: 'Texto de arriba', maxLongitud: 16, grupo: 'texto', visible: (p) => !esCarro(p) },
    { clave: 'textoAbajo', tipo: 'texto', etiqueta: 'Texto de abajo', maxLongitud: 12, grupo: 'texto', visible: (p) => !esCarro(p) },
    { clave: 'fuente', tipo: 'opcion', etiqueta: 'Tipo de letra', opciones: OPCIONES_FUENTE, grupo: 'texto' },
    { clave: 'alturaLetra', tipo: 'numero', etiqueta: 'Tamaño de las letras', unidad: 'mm', paso: 0.5, grupo: 'texto',
      visible: (p) => !esCarro(p) && Boolean(p.textoArriba.trim() || p.textoAbajo.trim() || p.adorno === 'estrellas') },
    { clave: 'reves', tipo: 'texto', etiqueta: 'Texto por detrás (hasta tres líneas)', maxLongitud: 24, multilinea: true, grupo: 'reves' },
    { clave: 'uso', tipo: 'opcion', etiqueta: '¿Para qué es?', grupo: 'medidas', recolocarVista: true, opciones: [
      { valor: 'juego', etiqueta: 'Juego o premio' }, { valor: 'carro', etiqueta: 'Carro de la compra' }] },
    { clave: 'diametro', tipo: 'numero', etiqueta: 'Tamaño', unidad: 'mm', paso: 1, grupo: 'medidas', visible: (p) => !esCarro(p) },
    { clave: 'grosor', tipo: 'numero', etiqueta: 'Grosor', unidad: 'mm', paso: 0.2, grupo: 'medidas', visible: (p) => !esCarro(p) },
    { clave: 'acabado', tipo: 'opcion', etiqueta: 'Letras', opciones: OPCIONES_ACABADO, grupo: 'acabado', visible: (p) => !esCarro(p) },
    { clave: 'alturaRelieve', tipo: 'numero', etiqueta: 'Profundidad de las letras', unidad: 'mm', paso: 0.2, grupo: 'acabado', visible: (p) => !esCarro(p) },
  ],
  rangos: (p) => ({
    diametro: { min: 25, max: 70 },
    grosor: { min: grosorMinimo(p, 2), max: 6 },
    alturaLetra: rangoLetraCurva(p),
    alturaRelieve: { min: 0.6, max: p.acabado === 'grabado' ? 1.6 : 2 },
    nivelImagen: RANGO_NIVEL_IMAGEN,
  }),
  fuentesNecesarias: (p) => [p.fuente],
  reglas: (p) => {
    if (!esCarro(p)) return [];
    const avisos: Aviso[] = [{ codigo: 'CARRO_PROBAR', gravedad: 'info',
      mensaje: 'Tiene el tamaño de una moneda de 1 euro y las letras van hundidas para que no se atasque. Pruébala con un adulto: no todos los carros son iguales.' }];
    if (!redondaDeVerdad(p)) {
      avisos.push({ codigo: 'CARRO_REDONDA', gravedad: 'info', mensaje: 'Para el carro tiene que ser redonda: hemos cambiado la forma.' });
    }
    return avisos;
  },
  build(p, { kit, fuente }) {
    const carro = esCarro(p);
    const silueta = siluetaMedalla(kit, carro && !redondaDeVerdad(p) ? 'circulo' : p.contorno, carro ? CARRO.diametro : p.diametro);
    return construirRedonda(kit, {
      cara: {
        silueta, fuente: fuente(p.fuente), fuenteId: p.fuente, orilla: p.orilla, adorno: carro ? 'ninguno' : p.adorno,
        textoArriba: carro ? '' : p.textoArriba, textoAbajo: carro ? '' : p.textoAbajo, alturaLetra: p.alturaLetra,
        centro: p.centro === 'texto' ? { tipo: 'texto', texto: p.texto } : { tipo: 'dibujo', icono: p.icono, imagen: ajustesImagen(p) },
        hundida: carro || p.acabado === 'grabado',
      },
      reves: p.reves, grosor: carro ? CARRO.grosor : p.grosor, alturaRelieve: carro ? CARRO.profundidad : p.alturaRelieve,
    });
  },
};
