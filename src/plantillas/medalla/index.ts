// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Medalla de premio: texto en curva, laurel o estrellas, un número o dibujo en el centro y presilla para la cinta. */
import type { Kit } from '../../motor/kit';
import type { Silueta } from '../../motor/medallas';
import { ajustesImagen, RANGO_NIVEL_IMAGEN, VALORES_IMAGEN } from '../comun';
import {
  campoImagenCentro, construirRedonda, grosorMinimo, opcionesContorno, OPCIONES_ADORNO, OPCIONES_ICONO_CENTRO, OPCIONES_ORILLA,
  rangoLetraCurva, siluetaMedalla, type ParamsRedonda,
} from '../redondas';
import { OPCIONES_ACABADO, OPCIONES_FUENTE, type Plantilla } from '../tipos';

export interface ParamsMedalla extends ParamsRedonda {
  /** Texto en curva de arriba (también da nombre al archivo). */
  texto: string;
  textoAbajo: string;
  textoCentro: string;
  colgar: 'cinta' | 'cordon' | 'nada';
  /** Ancho de la cinta en mm. */
  cinta: '10' | '15' | '20' | '25';
}

/** Holgura total a lo ancho para que la cinta pase sin arrugarse (mm). */
export const HOLGURA_CINTA = 2;
/** Alto de la ranura: cabe una cinta doblada y cosida. */
const ALTO_RANURA = 4;
/** Material alrededor de la ranura o del agujero. */
const MARCO = 3.5;
const DIAMETRO_CORDON = 5;

export function presillaMedalla(kit: Kit, p: Pick<ParamsMedalla, 'colgar' | 'cinta'>, s: Silueta) {
  if (p.colgar === 'nada') return undefined;
  const techo = s.perfil.bounds().max[1];
  const largo = p.colgar === 'cinta' ? Number(p.cinta) + HOLGURA_CINTA : DIAMETRO_CORDON;
  const alto = p.colgar === 'cinta' ? ALTO_RANURA : DIAMETRO_CORDON;
  const y = techo + 1 + alto / 2; // la ranura queda por encima del canto: no muerde el borde
  const hueco = p.colgar === 'cinta' ? kit.rectanguloRedondeado(largo, alto, 1.2).translate([0, y]) : kit.circulo(alto / 2, 0, y);
  // La presilla baja hasta meterse dentro de la cara, también en las esquinas.
  const medio = largo / 2 + MARCO;
  const r = s.radioCara * 0.97;
  const pie = s.cy + Math.sqrt(Math.max(0, r * r - medio * medio)) - 2;
  const cima = y + alto / 2 + MARCO;
  const lengueta = kit.rectanguloRedondeado(2 * medio, cima - pie, p.colgar === 'cinta' ? 3 : medio).translate([0, (cima + pie) / 2]);
  // Rellena el rincón entre la presilla y la medalla: sin ese ángulo vivo aguanta mejor los tirones.
  const perfil = kit.CS.union([lengueta, kit.circulo(r, 0, s.cy)]).offset(2.5, 'Round', 2, 48).offset(-2.5, 'Round', 2, 48);
  return { perfil, hueco };
}

export const medalla: Plantilla<ParamsMedalla> = {
  id: 'medalla',
  version: 1,
  nombre: 'Mi medalla',
  nombreCorto: 'Medalla',
  descripcion: 'Una medalla de premio con texto en curva y sitio para la cinta.',
  valoresIniciales: {
    contorno: 'circulo', orilla: 'liso',
    texto: 'CAMPEONES', textoAbajo: '2026', fuente: 'redonda', alturaLetra: 6,
    centro: 'texto', textoCentro: '1º', icono: 'copa', ...VALORES_IMAGEN, adorno: 'laurel',
    diametro: 70, grosor: 3, colgar: 'cinta', cinta: '20',
    reves: '', acabado: 'relieve', alturaRelieve: 1.2,
  },
  campos: [
    { clave: 'contorno', tipo: 'opcion', etiqueta: 'Forma', grupo: 'forma', recolocarVista: true,
      opciones: opcionesContorno(['circulo', 'roseta', 'sol', 'engranaje', 'hexagono', 'octogono', 'estrella', 'escudo']) },
    { clave: 'orilla', tipo: 'opcion', etiqueta: 'Borde', opciones: OPCIONES_ORILLA, grupo: 'forma' },
    { clave: 'texto', tipo: 'texto', etiqueta: 'Texto de arriba', maxLongitud: 20, grupo: 'texto' },
    { clave: 'textoAbajo', tipo: 'texto', etiqueta: 'Texto de abajo', maxLongitud: 14, grupo: 'texto' },
    { clave: 'fuente', tipo: 'opcion', etiqueta: 'Tipo de letra', opciones: OPCIONES_FUENTE, grupo: 'texto' },
    { clave: 'alturaLetra', tipo: 'numero', etiqueta: 'Tamaño de las letras', unidad: 'mm', paso: 0.5, grupo: 'texto' },
    { clave: 'centro', tipo: 'opcion', etiqueta: '¿Qué va en el centro?', grupo: 'decoracion', opciones: [
      { valor: 'texto', etiqueta: 'Un número o palabra' }, { valor: 'dibujo', etiqueta: 'Un dibujo' }] },
    { clave: 'textoCentro', tipo: 'texto', etiqueta: 'Número o palabra del centro', maxLongitud: 6, grupo: 'decoracion', visible: (p) => p.centro === 'texto' },
    { clave: 'icono', tipo: 'opcion', etiqueta: 'Dibujo', opciones: OPCIONES_ICONO_CENTRO, grupo: 'decoracion', visible: (p) => p.centro === 'dibujo' },
    campoImagenCentro<ParamsMedalla>(),
    { clave: 'adorno', tipo: 'opcion', etiqueta: 'Adorno', opciones: OPCIONES_ADORNO, grupo: 'decoracion' },
    { clave: 'colgar', tipo: 'opcion', etiqueta: 'Cómo se cuelga', grupo: 'fijacion', recolocarVista: true, opciones: [
      { valor: 'cinta', etiqueta: 'Con cinta' }, { valor: 'cordon', etiqueta: 'Con cordón' }, { valor: 'nada', etiqueta: 'No se cuelga' }] },
    { clave: 'cinta', tipo: 'opcion', etiqueta: 'Ancho de tu cinta', grupo: 'fijacion', visible: (p) => p.colgar === 'cinta',
      opciones: ['10', '15', '20', '25'].map((valor) => ({ valor, etiqueta: `${valor} mm` })) },
    { clave: 'reves', tipo: 'texto', etiqueta: 'Texto por detrás (hasta tres líneas)', maxLongitud: 36, multilinea: true, grupo: 'reves' },
    { clave: 'diametro', tipo: 'numero', etiqueta: 'Tamaño', unidad: 'mm', paso: 1, grupo: 'medidas' },
    { clave: 'grosor', tipo: 'numero', etiqueta: 'Grosor', unidad: 'mm', paso: 0.2, grupo: 'medidas' },
    { clave: 'acabado', tipo: 'opcion', etiqueta: 'Letras', opciones: OPCIONES_ACABADO, grupo: 'acabado' },
    { clave: 'alturaRelieve', tipo: 'numero', etiqueta: 'Profundidad de las letras', unidad: 'mm', paso: 0.2, grupo: 'acabado' },
  ],
  rangos: (p) => ({
    diametro: { min: 50, max: 100 },
    grosor: { min: grosorMinimo(p, 2.4), max: 6 },
    alturaLetra: rangoLetraCurva(p),
    alturaRelieve: { min: 0.6, max: p.acabado === 'grabado' ? 1.6 : 2.4 },
    nivelImagen: RANGO_NIVEL_IMAGEN,
  }),
  fuentesNecesarias: (p) => [p.fuente],
  build(p, { kit, fuente }) {
    const silueta = siluetaMedalla(kit, p.contorno, p.diametro);
    return construirRedonda(kit, {
      cara: {
        silueta, fuente: fuente(p.fuente), fuenteId: p.fuente, orilla: p.orilla, adorno: p.adorno,
        textoArriba: p.texto, textoAbajo: p.textoAbajo, alturaLetra: p.alturaLetra,
        centro: p.centro === 'texto' ? { tipo: 'texto', texto: p.textoCentro } : { tipo: 'dibujo', icono: p.icono, imagen: ajustesImagen(p) },
        hundida: p.acabado === 'grabado',
      },
      reves: p.reves, grosor: p.grosor, alturaRelieve: p.alturaRelieve, presilla: presillaMedalla(kit, p, silueta),
    });
  },
};
