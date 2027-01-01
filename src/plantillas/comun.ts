// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Piezas de construcción compartidas por las plantillas con cara decorada (texto + icono). */
import type { CrossSection } from 'manifold-3d';
import type { Forma, Icono, Kit } from '../motor/kit';
import type { Fuente } from '../motor/fuentes';
import type { Aviso, PlanoPieza } from '../motor/tipos';
import type { Campo } from './tipos';
import { decodificarImagen, fraccionDibujo } from '../motor/imagen';

/** Zona útil para texto dentro de cada forma (fracción de ancho, fracción de alto, desplazamiento vertical). */
const ZONA_UTIL: Record<Forma, [number, number, number]> = {
  rectangulo: [0.86, 0.72, 0],
  capsula: [0.8, 0.7, 0],
  circulo: [0.72, 0.5, 0],
  corazon: [0.62, 0.42, 0.1],
  estrella: [0.42, 0.3, -0.02],
  hexagono: [0.74, 0.55, 0],
  escudo: [0.7, 0.42, 0.12],
  nube: [0.7, 0.42, -0.1],
  camiseta: [0.52, 0.5, -0.06],
  triangulo: [0.6, 0.3, -0.27],
  ovalo: [0.76, 0.56, 0],
  casa: [0.62, 0.46, -0.23],
  octogono: [0.8, 0.6, 0],
  flor: [0.72, 0.5, 0],
  bocadillo: [0.8, 0.5, 0.12],
  etiqueta: [0.76, 0.74, 0],
  entrada: [0.76, 0.74, 0],
  mando: [0.72, 0.46, 0.12],
  manzana: [0.72, 0.4, -0.08],
  fantasma: [0.8, 0.44, -0.02],
  gato: [0.74, 0.4, -0.12],
  oso: [0.66, 0.42, -0.14],
  pez: [0.54, 0.42, -0.07],
  hueso: [0.72, 0.5, 0],
  cinta: [0.6, 0.6, 0.1],
  explosion: [0.64, 0.46, 0],
  corona: [0.72, 0.44, -0.22],
  diamante: [0.64, 0.5, 0.16],
  trebol: [0.78, 0.5, 0.06],
  sol: [0.66, 0.44, 0],
  seta: [0.82, 0.4, 0.13],
  libro: [0.9, 0.72, -0.03],
  mochila: [0.74, 0.6, -0.1],
  magdalena: [0.62, 0.5, -0.14],
  coche: [0.86, 0.38, -0.06],
  autobus: [0.88, 0.62, 0.08],
  cohete: [0.66, 0.36, 0],
  conejo: [0.76, 0.44, -0.16],
  perro: [0.78, 0.5, 0],
  rana: [0.82, 0.5, -0.1],
  ballena: [0.58, 0.4, -0.08],
  mariposa: [0.72, 0.5, -0.1],
  tortuga: [0.62, 0.42, -0.02],
  dinosaurio: [0.48, 0.42, -0.08],
};

export interface Zona { ancho: number; alto: number; cx: number; cy: number }

export function zonaUtil(forma: Forma, ancho: number, alto: number, margen = 2): Zona {
  const [fw, fh, dy] = ZONA_UTIL[forma];
  return { ancho: Math.max(1, ancho * fw - margen), alto: Math.max(1, alto * fh - margen), cx: 0, cy: alto * dy };
}

export type PosicionIcono = 'izquierda' | 'derecha' | 'arriba' | 'libre';

/** Opciones de «Dónde va el dibujo» comunes a las plantillas con cara decorada. */
export const OPCION_LIBRE = { valor: 'libre', etiqueta: 'Donde yo quiera' } as const;

/** Dibujo colocado a mano: centro (mm, respecto al centro de la base) y tamaño del lado (mm). */
export interface DibujoLibre { x: number; y: number; tamano: number }

/** Tamaño mínimo del dibujo colocado a mano (mm): por debajo, los trazos salen demasiado finos. */
export const TAMANO_DIBUJO_MIN = 6;

/** Separación entre el dibujo y el texto cuando se colocan solos (mm). */
const HUECO = 2;

/**
 * Dónde y de qué tamaño pone el programa el dibujo en las posiciones automáticas. Es una
 * función pura (sin geometría) para poder usarla también al pasar a «Donde yo quiera»:
 * así el dibujo empieza donde estaba y no da un salto.
 */
export function posicionAutomatica(zona: Zona, posicion: PosicionIcono, hayTexto: boolean): DibujoLibre {
  if (!hayTexto) {
    return { x: zona.cx, y: zona.cy, tamano: Math.min(zona.ancho, zona.alto) };
  }
  if (posicion === 'arriba') {
    const lado = Math.min(zona.alto * 0.5, zona.ancho);
    return { x: zona.cx, y: zona.cy + zona.alto / 2 - lado / 2, tamano: lado };
  }
  const lado = Math.min(zona.alto, zona.ancho * 0.3);
  const signo = posicion === 'derecha' ? 1 : -1;
  return { x: zona.cx + signo * (zona.ancho / 2 - lado / 2), y: zona.cy, tamano: lado };
}

export interface OpcionesCara {
  zona: Zona;
  fuente: Fuente;
  texto: string;
  alturaLetra: number;
  icono: Icono;
  posicionIcono: PosicionIcono;
  /** Obligatorio cuando `posicionIcono` es «libre». */
  libre?: DibujoLibre;
  /** Imagen propia del alumno (cuando `icono` es «imagen»). */
  imagen?: AjustesImagen;
}

/** Imagen propia: texto de la rejilla (motor/imagen.ts), «Cuánto dibujo» (5–95) y si va al revés. */
export interface AjustesImagen { codigo: string; nivel: number; invertir: boolean }

/** La imagen se puede leer y deja algo que fabricar. */
export function imagenUtil(im?: AjustesImagen): boolean {
  if (!im) return false;
  const r = decodificarImagen(im.codigo);
  return r !== null && fraccionDibujo(r, im.nivel, im.invertir) > 0;
}

/** Explica al alumno qué pasa con su imagen (falta, no se puede leer, no deja nada o lo llena todo). */
export function avisosImagen(im?: AjustesImagen): Aviso[] {
  if (!im || im.codigo === '') {
    return [{ codigo: 'IMG_FALTA', gravedad: 'info', mensaje: 'Sube una imagen para ponerla en tu pieza.' }];
  }
  const r = decodificarImagen(im.codigo);
  if (!r) return [{ codigo: 'IMG_ROTA', gravedad: 'aviso', mensaje: 'No hemos podido leer tu imagen. Vuelve a subirla.' }];
  const f = fraccionDibujo(r, im.nivel, im.invertir);
  if (f === 0) {
    return [{ codigo: 'IMG_VACIA', gravedad: 'aviso',
      mensaje: 'Con este ajuste no queda nada de tu imagen. Mueve «Cuánto dibujo» hacia «Mucho».' }];
  }
  if (f > 0.97) {
    return [{ codigo: 'IMG_LLENA', gravedad: 'aviso',
      mensaje: 'Tu imagen se ha convertido en un cuadrado lleno. Prueba «Al revés» o mueve «Cuánto dibujo» hacia «Poco».' }];
  }
  return [];
}

/** Perfil del dibujo elegido (un icono del catálogo o la imagen del alumno) en un cuadrado de `tamano` mm. */
export function perfilDibujo(kit: Kit, o: Pick<OpcionesCara, 'icono' | 'imagen'>, tamano: number): CrossSection {
  if (o.icono !== 'imagen') return kit.icono(o.icono, tamano);
  const im = o.imagen;
  return im ? kit.imagen(im.codigo, im.nivel, im.invertir, tamano) : kit.vacio();
}

export interface Cara {
  texto: CrossSection;
  icono: CrossSection;
  avisos: Aviso[];
  alturaLetraReal: number;
  /** Medidas reales del texto (mm). */
  tamanoTexto: { ancho: number; alto: number };
  /** Dónde ha quedado el centro del dibujo y su tamaño (si hay dibujo). */
  colocado: DibujoLibre | null;
}

/** Coloca texto e icono dentro de la zona. Si el texto no cabe, lo reduce y lo comunica. */
export function componerCara(kit: Kit, o: OpcionesCara): Cara {
  const avisos: Aviso[] = [];
  if (o.icono === 'imagen') avisos.push(...avisosImagen(o.imagen));
  // Sin imagen válida no se reserva sitio para el dibujo: el texto ocupa toda la zona.
  const hayIcono = o.icono !== 'ninguno' && (o.icono !== 'imagen' || imagenUtil(o.imagen));
  const hayTexto = o.texto.trim().length > 0;
  const { zona } = o;

  let cajaTexto = { ...zona };
  let icono = kit.vacio();
  let colocado: DibujoLibre | null = null;
  if (hayIcono) {
    if (o.posicionIcono === 'libre') {
      // Colocado a mano: el texto conserva toda la zona y el dibujo va donde diga el alumno.
      const l = o.libre ?? posicionAutomatica(zona, 'izquierda', hayTexto);
      icono = perfilDibujo(kit, o, l.tamano).translate([l.x, l.y]);
      colocado = l;
    } else {
      const a = posicionAutomatica(zona, o.posicionIcono, hayTexto);
      icono = perfilDibujo(kit, o, a.tamano).translate([a.x, a.y]);
      colocado = a;
      if (hayTexto && o.posicionIcono === 'arriba') {
        cajaTexto = { ...zona, alto: zona.alto - a.tamano - HUECO, cy: zona.cy - (a.tamano + HUECO) / 2 };
      } else if (hayTexto) {
        const signo = o.posicionIcono === 'izquierda' ? -1 : 1;
        cajaTexto = { ...zona, ancho: zona.ancho - a.tamano - HUECO, cx: zona.cx - signo * (a.tamano + HUECO) / 2 };
      }
    }
  }

  let texto = kit.vacio();
  let alturaLetraReal = 0;
  if (hayTexto) {
    const r = kit.texto(o.fuente, o.texto, o.alturaLetra);
    if (r.omitidos.length) {
      avisos.push({
        codigo: 'TXT_OMITIDOS', gravedad: 'aviso',
        mensaje: `Algunos símbolos no se pueden fabricar con esta letra y se han quitado: ${r.omitidos.join(' ')}`,
      });
    }
    const { perfil, escala } = kit.encajar(r.perfil, cajaTexto.ancho, cajaTexto.alto, 1);
    alturaLetraReal = o.alturaLetra * escala;
    if (escala < 0.98 && !perfil.isEmpty()) {
      avisos.push({
        codigo: 'TXT_REDUCIDO', gravedad: 'info',
        mensaje: `Tu texto no cabía y lo hemos hecho un poco más pequeño (letras de ${alturaLetraReal.toFixed(1).replace(".", ",")} mm).`,
      });
    }
    texto = perfil.translate([cajaTexto.cx, cajaTexto.cy]);
  }
  return { texto, icono, avisos, alturaLetraReal, tamanoTexto: kit.tamano(texto), colocado };
}

/**
 * Recorta el dibujo colocado a mano a la zona donde se puede fabricar y explica lo que pasa:
 * si se sale de la pieza, si pisa un agujero o si tapa las letras. Devuelve el dibujo ya recortado.
 *
 * - `permitida`: dónde puede ir la decoración (la base, algo hacia dentro).
 * - `agujeros`: zonas que deben quedar libres (agujeros y el material que los rodea).
 */
export function revisarDibujoLibre(
  icono: CrossSection, texto: CrossSection, permitida: CrossSection, agujeros: CrossSection[] = [],
): { icono: CrossSection; avisos: Aviso[] } {
  const avisos: Aviso[] = [];
  if (icono.isEmpty()) return { icono, avisos };
  const area = icono.area();
  let zona = permitida;
  let pisaAgujero = false;
  for (const a of agujeros) {
    if (icono.intersect(a).area() > 0.01) pisaAgujero = true;
    zona = zona.subtract(a);
  }
  const recortado = icono.intersect(zona);
  const queda = recortado.isEmpty() ? 0 : recortado.area();
  if (queda < 0.02 * area) {
    avisos.push({ codigo: 'DIB_FUERA', gravedad: 'aviso',
      mensaje: 'Tu dibujo se ha quedado fuera de la pieza. Muévelo hacia dentro para que se vea.' });
  } else if (pisaAgujero) {
    avisos.push({ codigo: 'DIB_AGUJERO', gravedad: 'aviso',
      mensaje: 'El dibujo pisa un agujero y le hemos quitado ese trozo. Muévelo un poco para verlo entero.' });
  } else if (queda < 0.99 * area) {
    avisos.push({ codigo: 'DIB_RECORTADO', gravedad: 'aviso',
      mensaje: 'Una parte del dibujo se sale del borde y la hemos recortado. Muévelo hacia dentro o hazlo más pequeño.' });
  }
  if (!texto.isEmpty() && queda > 0) {
    // Se cuenta también un pequeño margen: un dibujo pegado a las letras las emborrona al imprimir.
    const encima = recortado.intersect(texto.offset(0.6, 'Round')).area();
    if (encima > 0.03 * queda) {
      avisos.push({ codigo: 'DIB_TAPA_TEXTO', gravedad: 'aviso',
        mensaje: 'El dibujo está encima de las letras y no se leerán bien. Llévalo a un hueco libre o hazlo más pequeño.' });
    }
  }
  return { icono: recortado, avisos };
}

/** Rangos del dibujo colocado a mano: el centro puede moverse hasta que el dibujo toca el borde. */
export function rangosDibujoLibre(ancho: number, alto: number, tamano: number) {
  const tamanoMax = Math.max(TAMANO_DIBUJO_MIN, Math.floor(Math.min(ancho, alto)));
  const t = Math.min(Math.max(tamano, TAMANO_DIBUJO_MIN), tamanoMax);
  const mx = Math.max(0, (ancho - t) / 2), my = Math.max(0, (alto - t) / 2);
  return {
    iconoX: { min: -mx, max: mx },
    iconoY: { min: -my, max: my },
    tamanoIcono: { min: TAMANO_DIBUJO_MIN, max: tamanoMax },
  };
}

const redondear2 = (n: number) => Math.round(n * 100) / 100;

interface ConDibujo {
  ancho: number; alto: number; texto: string;
  posicionIcono: PosicionIcono; iconoX: number; iconoY: number; tamanoIcono: number;
}

/**
 * Ajustes del dibujo cuando cambia otro valor:
 * - al elegir «Donde yo quiera», el dibujo empieza en el sitio y tamaño donde estaba;
 * - si se cambian las medidas, el dibujo libre se mueve con ellas (sigue en el mismo «sitio» relativo).
 */
export function ajustarDibujo<P extends ConDibujo>(
  clave: string, p: P, anterior: P, zona: (p: P) => Zona, efectivos?: Record<string, number>,
): Partial<P> {
  if (clave === 'posicionIcono' && p.posicionIcono === 'libre' && anterior.posicionIcono !== 'libre') {
    // El motor ya ha calculado (con la geometría real) un buen sitio al lado del nombre; si no lo
    // hay, el dibujo empieza exactamente donde estaba.
    const a = efectivos?.inicioTamano
      ? { x: efectivos.inicioX, y: efectivos.inicioY, tamano: efectivos.inicioTamano }
      : posicionAutomatica(zona(anterior), anterior.posicionIcono, anterior.texto.trim().length > 0);
    const r = (n: number) => Math.round(n * 2) / 2;
    const cambios: Partial<ConDibujo & { alturaLetra: number }> = {
      iconoX: r(a.x), iconoY: r(a.y), tamanoIcono: Math.max(TAMANO_DIBUJO_MIN, Math.floor(a.tamano)),
    };
    // El texto ya no tiene que dejar sitio al dibujo: si se había reducido para caber, se queda
    // en el tamaño que tenía (si no, el nombre crecería de golpe y taparía el dibujo).
    const real = efectivos?.alturaLetra;
    const pedida = (p as P & { alturaLetra?: number }).alturaLetra;
    if (real !== undefined && real > 0 && pedida !== undefined && real < pedida - 0.05) cambios.alturaLetra = Math.floor(real * 2) / 2;
    return cambios as Partial<P>;
  }
  if (p.posicionIcono === 'libre' && (p.ancho !== anterior.ancho || p.alto !== anterior.alto)) {
    const fx = anterior.ancho > 0 ? p.ancho / anterior.ancho : 1;
    const fy = anterior.alto > 0 ? p.alto / anterior.alto : 1;
    return { iconoX: Math.round(p.iconoX * fx * 10) / 10, iconoY: Math.round(p.iconoY * fy * 10) / 10 } as Partial<P>;
  }
  return {};
}

/**
 * Sitio de partida para cuando el alumno pase a «Donde yo quiera». Entonces el texto ocupa toda
 * la zona (centrado, del mismo tamaño), así que se busca, con la geometría real, el dibujo más
 * grande que cabe a su lado (en el lado donde está ahora) sin salirse ni tapar las letras.
 */
function sugerirInicioLibre(kit: Kit, o: OpcionesCara, cara: Cara, dentro: CrossSection): Record<string, number> {
  if (!cara.colocado || o.icono === 'ninguno' || o.texto.trim().length === 0 || cara.texto.isEmpty()) return {};
  const { zona } = o;
  const { ancho: w, alto: h } = cara.tamanoTexto;
  for (let lado = cara.colocado.tamano; lado >= TAMANO_DIBUJO_MIN - 1e-9; lado = lado > TAMANO_DIBUJO_MIN ? Math.max(TAMANO_DIBUJO_MIN, lado * 0.9) : 0) {
    const t = Math.floor(lado);
    const [x, y] = o.posicionIcono === 'arriba'
      ? [zona.cx, zona.cy + h / 2 + HUECO + t / 2]
      : [zona.cx + (o.posicionIcono === 'derecha' ? 1 : -1) * (w / 2 + HUECO + t / 2), zona.cy];
    const xr = Math.round(x * 2) / 2, yr = Math.round(y * 2) / 2;
    const icono = perfilDibujo(kit, o, t).translate([xr, yr]);
    const fuera = icono.subtract(dentro);
    if (fuera.isEmpty() || fuera.area() < 0.005 * icono.area()) return { inicioX: xr, inicioY: yr, inicioTamano: t };
    if (lado === TAMANO_DIBUJO_MIN) break;
  }
  return {};
}

export interface OpcionesTerminar {
  /** Donde puede ir la decoración (normalmente la base algo hacia dentro). */
  permitida: CrossSection;
  /** Zona más estricta para el dibujo colocado a mano (p. ej. sin pisar un marco). Por defecto, `permitida`. */
  permitidaLibre?: CrossSection;
  /** Zonas que deben quedar libres de decoración (agujeros con su margen). */
  agujeros?: CrossSection[];
  /** Silueta de la pieza vista desde arriba, con sus agujeros, para el tablero de colocar. */
  silueta: CrossSection;
}

/**
 * Último paso común de las caras decoradas: recorta la decoración a la zona fabricable,
 * revisa el dibujo colocado a mano y prepara el plano para el tablero de la interfaz.
 */
export function terminarCara(kit: Kit, cara: Cara, opciones: OpcionesCara, o: OpcionesTerminar) {
  const libre = opciones.posicionIcono === 'libre';
  const agujeros = o.agujeros ?? [];
  const avisos = [...cara.avisos];
  let icono = cara.icono;
  const zonaLibre = o.permitidaLibre ?? o.permitida;
  if (libre) {
    const r = revisarDibujoLibre(cara.icono, cara.texto, zonaLibre, agujeros);
    icono = r.icono;
    avisos.push(...r.avisos);
  }
  let decoracion = kit.CS.union([cara.texto, icono]).intersect(libre ? zonaLibre : o.permitida);
  for (const a of agujeros) decoracion = decoracion.subtract(a);
  const plano: PlanoPieza<CrossSection> = {
    base: o.silueta,
    capas: [{ nombre: 'texto', perfil: cara.texto }],
    movil: cara.colocado && !cara.icono.isEmpty()
      ? { nombre: 'dibujo', perfil: cara.icono, ancla: [cara.colocado.x, cara.colocado.y] }
      : undefined,
  };
  return {
    decoracion,
    avisos,
    plano,
    efectivos: {
      ...(cara.alturaLetraReal > 0 ? { alturaLetra: redondear2(cara.alturaLetraReal) } : {}),
      ...(libre ? {} : sugerirInicioLibre(kit, opciones, cara, agujeros.reduce((z, a) => z.subtract(a), zonaLibre))),
    } as Record<string, number>,
    detalles: [{ nombre: 'texto', perfil: cara.texto }, { nombre: 'dibujo', perfil: icono }],
  };
}

// ---------- Imagen propia ----------

/** Parámetros de la imagen propia comunes a llavero, imán y placa. */
export interface ConImagen {
  /** Rejilla de la imagen en texto (motor/imagen.ts); vacío = sin imagen. */
  imagen: string;
  /** «Cuánto dibujo»: 5 (poco) a 95 (mucho). */
  nivelImagen: number;
  /** «Al revés»: lo que era fondo pasa a ser dibujo. */
  imagenAlReves: boolean;
}

export const VALORES_IMAGEN: ConImagen = { imagen: '', nivelImagen: 50, imagenAlReves: false };

export const RANGO_NIVEL_IMAGEN = { min: 5, max: 95 };

export function campoImagen<P extends ConImagen & { icono: string }>(): Campo<P> {
  return { clave: 'imagen', claveNivel: 'nivelImagen', claveInvertir: 'imagenAlReves', tipo: 'imagen', etiqueta: 'Tu imagen',
    grupo: 'decoracion', visible: (p) => p.icono === 'imagen' } as Campo<P>;
}

export const ajustesImagen = (p: ConImagen): AjustesImagen => ({ codigo: p.imagen, nivel: p.nivelImagen, invertir: p.imagenAlReves });
