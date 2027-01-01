// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Trofeo para competiciones: peana con texto y, encima, un remate (motor/trofeos.ts). */
import { REMATES_CON_CARA, type Adorno, type Icono, type Peana, type Remate } from '../../motor/formas';
import type { FuenteId } from '../../motor/fuentes';
import type { Aviso } from '../../motor/tipos';
import { construirPeana, construirRemate, RELIEVE_TROFEO } from '../../motor/trofeos';
import { LETRA_MINIMA } from '../camiseta';
import { ajustesImagen, componerCara, RANGO_NIVEL_IMAGEN, VALORES_IMAGEN, type ConImagen } from '../comun';
import { componerRedonda, OPCIONES_ADORNO, OPCIONES_ICONO_CENTRO, campoImagenCentro } from '../redondas';
import { OPCIONES_FUENTE, type Opcion, type Plantilla } from '../tipos';

export interface ParamsTrofeo extends ConImagen {
  remate: Remate;
  peana: Peana;
  /** Texto de la peana, hasta dos líneas (la primera da nombre al archivo). */
  texto: string;
  fuente: FuenteId;
  alturaLetra: number;
  centro: 'texto' | 'dibujo';
  textoCentro: string;
  icono: Icono;
  /** Solo en el medallón, que tiene sitio alrededor. */
  adorno: Adorno;
  reves: string;
  /** Altura total (mm). */
  altura: number;
  /** Ancho de la peana (mm). */
  ancho: number;
}

/** Profundidad del texto de detrás (mm). */
const FONDO_DETRAS = 0.8;
const conCara = (p: ParamsTrofeo) => REMATES_CON_CARA.includes(p.remate);

const OPCIONES_REMATE: readonly Opcion<Remate>[] = [
  { valor: 'copa', etiqueta: 'Copa', tema: 'Copas y coronas' },
  { valor: 'copaAlta', etiqueta: 'Copa alta', tema: 'Copas y coronas' },
  { valor: 'ensaladera', etiqueta: 'Copa ancha', tema: 'Copas y coronas' },
  { valor: 'corona', etiqueta: 'Corona', tema: 'Copas y coronas' },
  { valor: 'estrella', etiqueta: 'Estrella', tema: 'Con sitio para tu dibujo' },
  { valor: 'medallon', etiqueta: 'Medallón', tema: 'Con sitio para tu dibujo' },
  { valor: 'escudo', etiqueta: 'Escudo', tema: 'Con sitio para tu dibujo' },
  { valor: 'corazon', etiqueta: 'Corazón', tema: 'Con sitio para tu dibujo' },
  { valor: 'balon', etiqueta: 'Balón', tema: 'Deporte' },
  { valor: 'baloncesto', etiqueta: 'Baloncesto', tema: 'Deporte' },
  { valor: 'antorcha', etiqueta: 'Antorcha', tema: 'Deporte' },
  { valor: 'uno', etiqueta: 'Número 1', tema: 'Deporte' },
  { valor: 'peon', etiqueta: 'Ajedrez', tema: 'Juegos y cole' },
  { valor: 'lapiz', etiqueta: 'Lápiz', tema: 'Juegos y cole' },
  { valor: 'cohete', etiqueta: 'Cohete', tema: 'Juegos y cole' },
  { valor: 'diamante', etiqueta: 'Diamante', tema: 'Juegos y cole' },
];

const OPCIONES_PEANA: readonly Opcion<Peana>[] = [
  { valor: 'escalones', etiqueta: 'Con escalón' },
  { valor: 'dosEscalones', etiqueta: 'Dos escalones' },
  { valor: 'cuadrada', etiqueta: 'Lisa' },
  { valor: 'marco', etiqueta: 'Con marco' },
  { valor: 'inclinada', etiqueta: 'Inclinada' },
  { valor: 'hexagonal', etiqueta: 'Hexagonal' },
  { valor: 'podio', etiqueta: 'Podio' },
  { valor: 'redonda', etiqueta: 'Redonda' },
  { valor: 'ovalada', etiqueta: 'Ovalada' },
  { valor: 'aros', etiqueta: 'Con aros' },
];

/** Altura de la peana: algo más de una cuarta parte del trofeo, con sitio para dos líneas legibles. */
export const altoPeana = (altura: number) => Math.max(20, Math.round(altura * 0.27 * 10) / 10);

export const trofeo: Plantilla<ParamsTrofeo> = {
  id: 'trofeo',
  version: 1,
  nombre: 'Mi trofeo',
  nombreCorto: 'Trofeo',
  descripcion: 'Un trofeo de pie, con peana y texto, para las competiciones del cole.',
  dePie: true,
  partesColor: { base: 'peana', detalle: 'trofeo' },
  valoresIniciales: {
    remate: 'copa', peana: 'escalones',
    texto: 'CAMPEONES\n2026', fuente: 'redonda', alturaLetra: 5,
    centro: 'texto', textoCentro: '1º', icono: 'estrella', ...VALORES_IMAGEN, adorno: 'laurel',
    reves: '', altura: 100, ancho: 58,
  },
  campos: [
    { clave: 'remate', tipo: 'opcion', etiqueta: '¿Qué trofeo quieres?', grupo: 'forma', recolocarVista: true, opciones: OPCIONES_REMATE },
    { clave: 'peana', tipo: 'opcion', etiqueta: 'Peana (la parte de abajo)', grupo: 'peana', opciones: OPCIONES_PEANA },
    { clave: 'texto', tipo: 'texto', etiqueta: 'Texto de la peana (hasta dos líneas)', maxLongitud: 32, multilinea: true, grupo: 'texto' },
    { clave: 'fuente', tipo: 'opcion', etiqueta: 'Tipo de letra', opciones: OPCIONES_FUENTE, grupo: 'texto' },
    { clave: 'alturaLetra', tipo: 'numero', etiqueta: 'Tamaño de las letras', unidad: 'mm', paso: 0.5, grupo: 'texto' },
    { clave: 'centro', tipo: 'opcion', etiqueta: '¿Qué va en el centro?', grupo: 'decoracion', visible: conCara, opciones: [
      { valor: 'texto', etiqueta: 'Un número o palabra' }, { valor: 'dibujo', etiqueta: 'Un dibujo' }] },
    { clave: 'textoCentro', tipo: 'texto', etiqueta: 'Número o palabra del centro', maxLongitud: 6, grupo: 'decoracion', visible: (p) => conCara(p) && p.centro === 'texto' },
    { clave: 'icono', tipo: 'opcion', etiqueta: 'Dibujo', opciones: OPCIONES_ICONO_CENTRO, grupo: 'decoracion', visible: (p) => conCara(p) && p.centro === 'dibujo' },
    { ...campoImagenCentro<ParamsTrofeo>(), visible: (p) => conCara(p) && p.centro === 'dibujo' && p.icono === 'imagen' },
    { clave: 'adorno', tipo: 'opcion', etiqueta: 'Adorno', grupo: 'decoracion', visible: (p) => p.remate === 'medallon',
      opciones: OPCIONES_ADORNO.filter((o) => o.valor !== 'estrellas') },
    { clave: 'reves', tipo: 'texto', etiqueta: 'Texto por detrás de la peana', maxLongitud: 32, multilinea: true, grupo: 'reves' },
    { clave: 'altura', tipo: 'numero', etiqueta: 'Altura del trofeo', unidad: 'mm', paso: 1, grupo: 'medidas', recolocarVista: true },
    { clave: 'ancho', tipo: 'numero', etiqueta: 'Ancho de la peana', unidad: 'mm', paso: 1, grupo: 'medidas' },
  ],
  rangos: (p) => ({
    altura: { min: 70, max: 150 },
    // Más estrecha se volcaría con facilidad; más ancha gasta mucho plástico.
    ancho: { min: Math.ceil(p.altura * 0.5), max: Math.round(p.altura * 0.8) },
    alturaLetra: { min: LETRA_MINIMA[p.fuente], max: Math.max(LETRA_MINIMA[p.fuente], Math.floor(altoPeana(p.altura) * 0.45)) },
    nivelImagen: RANGO_NIVEL_IMAGEN,
  }),
  // Al crecer, crece entero: la peana y las letras guardan la proporción.
  alCambiar: (clave, p, anterior) => {
    if (clave !== 'altura') return {};
    const f = p.altura / anterior.altura;
    return { ancho: Math.round(p.ancho * f), alturaLetra: Math.round(p.alturaLetra * f * 2) / 2 };
  },
  fuentesNecesarias: (p) => [p.fuente],
  build(p, { kit, fuente }) {
    const letra = fuente(p.fuente);
    const hp = altoPeana(p.altura);
    const peana = construirPeana(kit, p.peana, p.ancho, hp);
    const remate = construirRemate(kit, p.remate, p.altura - hp, peana.radioLibre);
    const avisos: Aviso[] = [];
    const detalles = [];

    // ---- Peana: texto delante en relieve y detrás hundido ----
    const { ancho, z0, z1 } = peana.frente;
    const zona = { ancho, alto: z1 - z0 - 3, cx: 0, cy: (z0 + z1) / 2 };
    const cara = (texto: string, alturaLetra: number) =>
      componerCara(kit, { zona, fuente: letra, texto, alturaLetra, icono: 'ninguno', posicionIcono: 'izquierda' });
    const delante = cara(p.texto, p.alturaLetra);
    const detras = cara(p.reves, Math.max(5, LETRA_MINIMA[p.fuente]));
    let abajo = kit.relieveDePie(peana.solido, delante.texto, peana.cuerpo(RELIEVE_TROFEO));
    abajo = kit.grabadoDePie(abajo, detras.texto, peana.cuerpo(-FONDO_DETRAS), 'detras');
    avisos.push(...delante.avisos, ...detras.avisos.filter((a) => a.codigo !== 'TXT_REDUCIDO'));
    detalles.push({ nombre: 'texto', perfil: kit.CS.union([delante.texto, detras.texto]) });

    // ---- Remate: número, palabra o dibujo en el centro ----
    let arriba = remate.solido;
    if (remate.cara && remate.mayor) {
      const { radio, z } = remate.cara;
      const esMedallon = p.remate === 'medallon';
      const c = componerRedonda(kit, {
        silueta: { perfil: kit.circulo(radio), radioCara: radio, cy: 0, anilloRedondo: true },
        fuente: letra, fuenteId: p.fuente, orilla: esMedallon ? 'liso' : 'ninguno', adorno: esMedallon ? p.adorno : 'ninguno',
        textoArriba: '', textoAbajo: '', alturaLetra: p.alturaLetra, hundida: false,
        centro: p.centro === 'texto' ? { tipo: 'texto', texto: p.textoCentro } : { tipo: 'dibujo', icono: p.icono, imagen: ajustesImagen(p) },
      });
      arriba = kit.relieveDePie(arriba, c.decoracion.translate([0, z]), remate.mayor);
      avisos.push(...c.avisos);
      detalles.push(...c.detalles);
    }
    if (remate.hueco) arriba = arriba.subtract(remate.hueco);

    // El pie se mete un poco en la peana para que todo sea una sola pieza.
    const SOLAPE = 0.5;
    const pie = kit.extruir(kit.circulo(Math.min(peana.radioLibre, 4)), 2 * SOLAPE, hp - SOLAPE);
    const solido = kit.M.union([abajo, arriba.translate([0, 0, hp]), pie]);
    kit.segundoColorDesde(solido, hp);
    return { solido, detalles, avisos };
  },
};
