// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Camiseta de mi equipo: silueta de camiseta con dorsal (nombre, número grande y dos líneas de
 * texto), franjas en las mangas y abajo, y borde. Sirve de imán, de colgante/llavero o de adorno.
 *
 * Todo lo decorativo (letras, número, franjas, borde) se construye con kit.relieve/kit.grabado y la
 * base con kit.extruir: así la decoración puede salir en un segundo color.
 */
import type { CrossSection } from 'manifold-3d';
import { CAMISETA } from '../../motor/camiseta';
import type { FuenteId } from '../../motor/fuentes';
import type { Kit } from '../../motor/kit';
import type { Aviso } from '../../motor/tipos';
import { GROSOR_IMAN, HOLGURA_IMAN, HOLGURA_PROFUNDIDAD, IMAN_POR_DEFECTO, IMANES, PARED_IMAN, SUELO_MINIMO, type ImanId } from '../iman';
import { OPCIONES_ACABADO, OPCIONES_FUENTE, type Plantilla } from '../tipos';

export interface ParamsCamiseta {
  nombre: string;
  numero: string;
  linea1: string;
  linea2: string;
  fuente: FuenteId;
  franjasMangas: boolean;
  franjaAbajo: boolean;
  borde: boolean;
  ancho: number;
  alto: number;
  grosor: number;
  acabado: 'relieve' | 'grabado';
  alturaRelieve: number;
  uso: 'iman' | 'colgar' | 'adorno';
  iman: ImanId;
}

/** Ancho / alto de la silueta (igual que PROPORCION_NATURAL.camiseta). */
export const PROPORCION_CAMISETA = 1.01;
const ANCHO_BORDE = 1.6;
/** Grosor de las franjas: una fracción del tamaño, nunca menos de 2 mm (se imprime bien). */
const franja = (alto: number) => Math.max(2, alto * 0.04);
/** Tira de color de la camiseta entre el canto (o el borde) y cada franja (mm). */
const SEPARACION_FRANJA = 1.8;
const DIAMETRO_COLGAR = 5;
/** Grosor para colgar o de adorno (sin hueco de imán). */
const GROSOR_SIN_IMAN = 4;
const ANILLO_COLGAR = 2.5;

/**
 * Altura de mayúscula mínima (mm) de los textos pequeños, según la letra: por debajo, más del 5 %
 * del trazo mide menos de 0,8 mm (regla A1). Medido con «FÚTBOL SALA · 2026 ÑANDÚ».
 * La deportiva (estrecha) necesita letras más altas que la redonda; la cursiva (trazos de enlace
 * finos) y la de videojuego (píxeles de un solo trazo) todavía más.
 */
export const LETRA_MINIMA: Record<FuenteId, number> = {
  deportiva: 5.5, clara: 5, redonda: 4.5, divertida: 4.5, cursiva: 7, videojuego: 7.5,
};
const NUMERO_MINIMO = 8;

export function profundidadHuecoCamiseta(p: ParamsCamiseta): number {
  return IMANES[p.iman].altura + HOLGURA_PROFUNDIDAD;
}

export function grosorMinimoCamiseta(p: ParamsCamiseta): number {
  const grabado = p.acabado === 'grabado' ? p.alturaRelieve : 0;
  return p.uso === 'iman' ? profundidadHuecoCamiseta(p) + SUELO_MINIMO + grabado : 2.4 + grabado;
}

export const camiseta: Plantilla<ParamsCamiseta> = {
  id: 'camiseta',
  version: 2,
  nombre: 'Mi camiseta de equipo',
  nombreCorto: 'Camiseta',
  descripcion: 'Una camiseta con tu nombre, tu número y franjas, para la nevera o para colgar.',
  // Versión 1 tenía un solo interruptor «franjas» para mangas y abajo.
  migrar: (e) => ('franjas' in e && typeof e.franjas === 'boolean' && !('franjasMangas' in e)
    ? { franjasMangas: e.franjas, franjaAbajo: e.franjas } : {}),
  valoresIniciales: {
    nombre: 'LUCÍA', numero: '10', linea1: 'MI EQUIPO', linea2: 'FÚTBOL 2026',
    fuente: 'deportiva', franjasMangas: true, franjaAbajo: true, borde: true,
    ancho: 80, alto: 79, grosor: GROSOR_IMAN,
    acabado: 'relieve', alturaRelieve: 1.2,
    uso: 'iman', iman: IMAN_POR_DEFECTO,
  },
  campos: [
    { clave: 'nombre', tipo: 'texto', etiqueta: 'Nombre (arriba)', maxLongitud: 12, grupo: 'texto' },
    { clave: 'numero', tipo: 'texto', etiqueta: 'Número', maxLongitud: 2, grupo: 'texto' },
    { clave: 'linea1', tipo: 'texto', etiqueta: 'Frase debajo del número', maxLongitud: 14, grupo: 'texto' },
    { clave: 'linea2', tipo: 'texto', etiqueta: 'Frase pequeña', maxLongitud: 18, grupo: 'texto' },
    { clave: 'fuente', tipo: 'opcion', etiqueta: 'Tipo de letra', opciones: OPCIONES_FUENTE, grupo: 'texto' },
    { clave: 'franjasMangas', tipo: 'interruptor', etiqueta: 'Franjas en las mangas', grupo: 'estilo' },
    { clave: 'franjaAbajo', tipo: 'interruptor', etiqueta: 'Franja abajo', grupo: 'estilo' },
    { clave: 'borde', tipo: 'interruptor', etiqueta: 'Borde alrededor', grupo: 'estilo' },
    { clave: 'uso', tipo: 'opcion', etiqueta: '¿Para qué la quieres?', grupo: 'uso', opciones: [
      { valor: 'iman', etiqueta: 'Imán para la nevera' }, { valor: 'colgar', etiqueta: 'Para colgar o llavero' }, { valor: 'adorno', etiqueta: 'Solo adorno' }] },
    { clave: 'iman', tipo: 'opcion', etiqueta: 'Imán de neodimio que vas a usar', grupo: 'uso', visible: (p) => p.uso === 'iman',
      opciones: Object.entries(IMANES).map(([valor, i]) => ({ valor, etiqueta: i.etiqueta })) },
    { clave: 'ancho', tipo: 'numero', etiqueta: 'Ancho', unidad: 'mm', paso: 1, grupo: 'medidas' },
    { clave: 'alto', tipo: 'numero', etiqueta: 'Alto', unidad: 'mm', paso: 1, grupo: 'medidas' },
    { clave: 'grosor', tipo: 'numero', etiqueta: 'Grosor', unidad: 'mm', paso: 0.2, grupo: 'medidas' },
    { clave: 'acabado', tipo: 'opcion', etiqueta: 'Letras', opciones: OPCIONES_ACABADO, grupo: 'acabado' },
    { clave: 'alturaRelieve', tipo: 'numero', etiqueta: 'Profundidad de las letras', unidad: 'mm', paso: 0.2, grupo: 'acabado' },
  ],
  rangos: (p) => ({
    ancho: { min: 50, max: 120 },
    alto: { min: Math.round(50 / PROPORCION_CAMISETA), max: Math.round(120 / PROPORCION_CAMISETA) },
    grosor: { min: Math.ceil(grosorMinimoCamiseta(p) * 10) / 10, max: 8 },
    alturaRelieve: { min: 0.6, max: p.acabado === 'grabado' ? 1.6 : 2.4 },
  }),
  // La camiseta guarda siempre su forma: el ancho y el alto cambian juntos.
  alCambiar: (clave, p, anterior) => {
    // Con imán hace falta una pieza gruesa (el hueco es hondo); sin imán, la de siempre, más ligera.
    if (clave === 'uso' && (p.uso === 'iman') !== (anterior.uso === 'iman')) return { grosor: p.uso === 'iman' ? GROSOR_IMAN : GROSOR_SIN_IMAN };
    if (clave === 'ancho') return { alto: Math.round(p.ancho / PROPORCION_CAMISETA) };
    if (clave === 'alto') return { ancho: Math.round(p.alto * PROPORCION_CAMISETA) };
    return {};
  },
  fuentesNecesarias: (p) => [p.fuente],
  piezasCompradas: (p) => (p.uso === 'iman' ? [{ tipo: 'iman-disco', diametro: IMANES[p.iman].diametro, grosor: IMANES[p.iman].altura }] : []),
  build(p, { kit, fuente }) {
    const avisos: Aviso[] = [];
    // Paso de las unidades del dibujo a milímetros (el mismo que aplica formaBase).
    const natural = kit.perfilCamiseta().bounds();
    const sx = p.ancho / (natural.max[0] - natural.min[0]);
    const sy = p.alto / (natural.max[1] - natural.min[1]);
    const cy = (natural.min[1] + natural.max[1]) / 2;
    const Y = (y: number) => (y - cy) * sy;
    const aMm = (cs: CrossSection) => cs.translate([0, -cy]).scale([sx, sy]);

    const silueta = kit.formaBase('camiseta', p.ancho, p.alto);
    let contorno = silueta;
    const agujeros: [number, number][] = [];

    // Colgar: lengüeta en el centro del cuello, como una camiseta en su percha.
    if (p.uso === 'colgar') {
      const rAg = DIAMETRO_COLGAR / 2;
      const yAg = Y(CAMISETA.fondoCuello) + rAg + 0.8;
      const rLen = rAg + ANILLO_COLGAR;
      const puente = kit.CS.square([2 * rLen, rLen + 3], false).translate([-rLen, yAg - rLen - 3]);
      contorno = kit.CS.union([contorno, kit.circulo(rLen, 0, yAg), puente]);
      agujeros.push([0, yAg]);
    }

    let solido = kit.extruir(contorno, p.grosor);
    for (const [x, y] of agujeros) solido = kit.agujero(solido, DIAMETRO_COLGAR, x, y);

    // Imán: hueco por detrás, en la parte ancha del cuerpo.
    if (p.uso === 'iman') {
      const hueco = kit.circulo(IMANES[p.iman].diametro / 2 + HOLGURA_IMAN, 0, Y(62));
      solido = kit.alojamientoInferior(solido, hueco, profundidadHuecoCamiseta(p));
      const pared = hueco.offset(PARED_IMAN, 'Round').subtract(silueta);
      if (!pared.isEmpty() && pared.area() > 0.01) {
        avisos.push({ codigo: 'IMAN_PARED', gravedad: 'bloqueo',
          mensaje: 'El imán no cabe bien en esta camiseta. Hazla más grande o elige un imán más pequeño.' });
      }
    }

    // ---- Estilo: borde y franjas ----
    const margen = (p.borde ? ANCHO_BORDE : 0) + 1.2;
    const interior = silueta.offset(-margen, 'Round');
    const estilo: CrossSection[] = [];
    if (p.borde) {
      estilo.push(p.acabado === 'relieve'
        ? silueta.subtract(silueta.offset(-ANCHO_BORDE, 'Round'))
        // Grabado: el surco se separa del canto para no debilitar la pared exterior.
        : silueta.offset(-0.8, 'Round').subtract(silueta.offset(-0.8 - ANCHO_BORDE, 'Round')));
    }
    const gf = franja(p.alto);
    // Entre la franja y el canto queda siempre una tira de color de la camiseta (como en la referencia).
    const separacion = margen + SEPARACION_FRANJA;
    // En relieve las franjas llegan al canto; hundidas, se quedan a 0,8 mm para no dejar una pared finísima.
    const limite = silueta.offset(p.acabado === 'relieve' ? -0.4 : -0.8, 'Round');
    if (p.franjasMangas) estilo.push(...franjasMangas(kit, aMm, gf, separacion, sy).map((f) => f.intersect(limite)));
    if (p.franjaAbajo) {
      const yBajo = Y(0) + separacion + gf / 2;
      estilo.push(kit.CS.square([p.ancho, gf], true).translate([0, yBajo]).intersect(limite));
    }
    let decoEstilo = estilo.length ? kit.CS.union(estilo) : kit.vacio();
    for (const [x, y] of agujeros) decoEstilo = decoEstilo.subtract(kit.circulo(DIAMETRO_COLGAR / 2 + 1.2, x, y));

    // ---- Dorsal: nombre, número y dos líneas, de arriba abajo ----
    const anchoCuerpo = 2 * CAMISETA.bajo[0] * sx - 2 * margen;
    const arriba = Y(CAMISETA.fondoCuello) - margen - 1;
    const abajo = p.franjaAbajo ? Y(0) + margen + SEPARACION_FRANJA + gf + 1.5 : Y(0) + margen + 1;
    const dorsal = componerDorsal(kit, fuente(p.fuente), p, { ancho: anchoCuerpo, arriba, abajo });
    avisos.push(...dorsal.avisos);
    const textos = dorsal.perfil.intersect(interior);

    const decoracion = kit.CS.union([textos, decoEstilo]);
    solido = p.acabado === 'relieve'
      ? kit.relieve(solido, decoracion, p.grosor, p.alturaRelieve)
      : kit.grabado(solido, decoracion, p.grosor, p.alturaRelieve);

    return {
      solido,
      detalles: [{ nombre: 'texto', perfil: textos }, { nombre: 'dibujo', perfil: decoEstilo }],
      avisos,
    };
  },
};

/** Franjas paralelas al puño de cada manga, como en las camisetas de verdad. */
function franjasMangas(kit: Kit, aMm: (cs: CrossSection) => CrossSection, grosorMm: number, separacionMm: number, sy: number): CrossSection[] {
  const [xi, yi] = CAMISETA.punoInterior, [xe, ye] = CAMISETA.punoExterior;
  const angulo = Math.atan2(ye - yi, xe - xi);
  const normal: [number, number] = [-Math.sin(angulo), Math.cos(angulo)]; // hacia el hombro
  const grosor = grosorMm / sy;
  const distancia = (separacionMm + grosorMm / 2) / sy; // desde el puño, en unidades del dibujo
  const cx = (xi + xe) / 2 + normal[0] * distancia, cyN = (yi + ye) / 2 + normal[1] * distancia;
  const banda = kit.CS.square([60, grosor], true).rotate((angulo * 180) / Math.PI).translate([cx, cyN]);
  // Solo dentro de la manga: la banda se corta en la costura (axila → hombro) y no entra en el cuerpo.
  const manga = kit.poligono([CAMISETA.axila, CAMISETA.punoInterior, CAMISETA.punoExterior, CAMISETA.hombro]);
  const derecha = aMm(banda.intersect(manga));
  return [derecha, derecha.mirror([1, 0])];
}

interface Hueco { ancho: number; arriba: number; abajo: number }

const coma = (n: number) => n.toFixed(1).replace('.', ',');

/**
 * Coloca los textos del dorsal de arriba abajo. El número ocupa el espacio que dejan los demás
 * (como en las camisetas reales). Si una frase no cabe a lo ancho, primero se juntan sus letras y
 * después se hace más pequeña; si queda por debajo del mínimo imprimible, se avisa.
 */
function componerDorsal(kit: Kit, fuente: Parameters<Kit['texto']>[0], p: ParamsCamiseta, h: Hueco) {
  const avisos: Aviso[] = [];
  const H = p.alto;
  const minima = LETRA_MINIMA[p.fuente];
  const hueco = Math.max(1.8, H * 0.035);
  type Linea = { texto: string; altura: number; espaciado: number; nombre: string; esNumero?: boolean };
  const lineas = ([
    { texto: p.nombre, altura: Math.max(minima, H * 0.09), espaciado: 0.14, nombre: 'El nombre' },
    { texto: p.numero, altura: 0, espaciado: 0.02, nombre: 'El número', esNumero: true },
    { texto: p.linea1, altura: Math.max(minima, H * 0.075), espaciado: 0.04, nombre: 'La frase' },
    { texto: p.linea2, altura: Math.max(minima, H * 0.05), espaciado: 0.12, nombre: 'La frase pequeña' },
  ] as Linea[]).filter((l) => l.texto.trim().length > 0);

  // Las letras con tilde o la Ñ suben por encima de la mayúscula: se reserva un poco más de alto.
  const caja = (l: Linea) => l.altura * (l.esNumero ? 1.08 : 1.4);
  const disponible = h.arriba - h.abajo;
  const numero = lineas.find((l) => l.esNumero);
  if (numero) {
    const resto = lineas.filter((l) => l !== numero).reduce((s, l) => s + caja(l), 0) + hueco * (lineas.length - 1);
    numero.altura = Math.max(NUMERO_MINIMO, Math.min(H * 0.36, (disponible - resto) / 1.08));
  }
  let total = lineas.reduce((s, l) => s + caja(l), 0) + hueco * Math.max(0, lineas.length - 1);
  // Si aun así no cabe (camiseta pequeña con todos los textos), se reduce todo por igual.
  if (total > disponible) {
    const f = disponible / total;
    for (const l of lineas) l.altura *= f;
    total = disponible;
  }

  const omitidos = new Set<string>();
  const perfiles: CrossSection[] = [];
  // Lo que sobra de alto se reparte arriba y abajo para que el dorsal quede centrado.
  let y = h.arriba - (disponible - total) * (numero ? 0.35 : 0.5);
  for (const l of lineas) {
    const alto = caja(l);
    const texto = l.texto.toUpperCase();
    let r = kit.texto(fuente, texto, l.altura, 1.25, l.espaciado);
    for (const esp of [l.espaciado / 2, 0]) {
      if (kit.tamano(r.perfil).ancho <= h.ancho || l.espaciado === 0) break;
      r = kit.texto(fuente, texto, l.altura, 1.25, esp);
    }
    r.omitidos.forEach((c) => omitidos.add(c));
    const { perfil, escala } = kit.encajar(r.perfil, h.ancho, alto, 1);
    const real = l.altura * escala;
    const limite = l.esNumero ? NUMERO_MINIMO : minima;
    if (!perfil.isEmpty() && real < limite - 0.05) {
      avisos.push({ codigo: 'CAMISETA_LETRA_PEQUENA', gravedad: 'aviso',
        mensaje: `${l.nombre} tiene demasiadas letras para esta camiseta: quedan muy pequeñas (${coma(real)} mm) y pueden salir mal. Escribe menos letras o haz la camiseta más grande.` });
    } else if (escala < 0.97 && !perfil.isEmpty()) {
      avisos.push({ codigo: 'TXT_REDUCIDO', gravedad: 'info',
        mensaje: `${l.nombre} no cabía y lo hemos hecho un poco más pequeño (letras de ${coma(real)} mm).` });
    }
    perfiles.push(perfil.translate([0, y - alto / 2]));
    y -= alto + hueco;
  }
  if (omitidos.size) {
    avisos.push({ codigo: 'TXT_OMITIDOS', gravedad: 'aviso',
      mensaje: `Algunos símbolos no se pueden fabricar con esta letra y se han quitado: ${[...omitidos].join(' ')}` });
  }
  return { perfil: perfiles.length ? kit.CS.union(perfiles) : kit.vacio(), avisos };
}
