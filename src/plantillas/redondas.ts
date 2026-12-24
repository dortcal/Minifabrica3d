// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Lo que comparten las medallas y las fichas: una cara redonda con borde decorado, texto en curva,
 * laurel o estrellas y algo grande en el centro, más un texto hundido por detrás.
 *
 * De fuera hacia dentro: canto → borde (`orilla`) → franja del texto en curva → laurel → centro.
 */
import type { CrossSection } from 'manifold-3d';
import type { Adorno, Contorno, Icono, Orilla } from '../motor/formas';
import type { Fuente, FuenteId } from '../motor/fuentes';
import type { Kit } from '../motor/kit';
import { anchoOrilla, HUECO_LAUREL, perfilLaurel, perfilOrilla, siluetaMedalla, type Silueta } from '../motor/medallas';
import type { Aviso, Pieza } from '../motor/tipos';
import { avisosImagen, campoImagen, imagenUtil, perfilDibujo, type AjustesImagen, type ConImagen } from './comun';
import { LETRA_MINIMA } from './camiseta';
import { OPCIONES_ICONO, type Campo } from './tipos';

/** Profundidad del texto de la cara de atrás (mm): 3 capas de 0,2. */
export const FONDO_REVES = 0.6;
/** Material que siempre queda entre las dos caras hundidas (mm). */
const ALMA_MINIMA = 1.2;
/** Letra más pequeña de la cara de atrás: la primera capa se aplasta y come detalle. */
const LETRA_MINIMA_REVES = 5;
/** Aire entre el borde, las letras y el centro (mm). */
const AIRE = 1.2;

export const OPCIONES_CONTORNO: Record<Contorno, string> = {
  circulo: 'Redonda', estriado: 'Moneda', roseta: 'Flor', sol: 'Sol', engranaje: 'Engranaje', hexagono: 'Hexágono', escudo: 'Escudo', octogono: 'Octógono', estrella: 'Estrella',
};
export const opcionesContorno = (ids: Contorno[]) => ids.map((valor) => ({ valor, etiqueta: OPCIONES_CONTORNO[valor] }));

export const OPCIONES_ORILLA = [
  { valor: 'liso', etiqueta: 'Liso' }, { valor: 'puntos', etiqueta: 'Bolitas' },
  { valor: 'bloques', etiqueta: 'Bloques' }, { valor: 'ninguno', etiqueta: 'Sin borde' },
] as const;

export const OPCIONES_ADORNO = [
  { valor: 'laurel', etiqueta: 'Laurel' }, { valor: 'estrellas', etiqueta: 'Estrellas' }, { valor: 'ninguno', etiqueta: 'Sin adorno' },
] as const;

/** En el centro siempre hay algo que elegir: «Sin dibujo» no tiene sentido aquí. */
export const OPCIONES_ICONO_CENTRO = OPCIONES_ICONO.filter((o) => o.valor !== 'ninguno');

export interface ParamsRedonda extends ConImagen {
  contorno: Contorno;
  orilla: Orilla;
  adorno: Adorno;
  /** Qué va en el centro. */
  centro: 'texto' | 'dibujo';
  icono: Icono;
  fuente: FuenteId;
  /** Altura de las letras en curva (mm). */
  alturaLetra: number;
  diametro: number;
  grosor: number;
  reves: string;
  acabado: 'relieve' | 'grabado';
  alturaRelieve: number;
}

/** Tarjeta «Mi imagen» solo cuando el centro es un dibujo. */
export function campoImagenCentro<P extends Pick<ParamsRedonda, 'centro' | 'icono' | keyof ConImagen>>(): Campo<P> {
  return { ...campoImagen<P>(), visible: (p) => p.centro === 'dibujo' && p.icono === 'imagen' };
}

/** Grosor mínimo para que quede material entre lo hundido por delante y por detrás. */
export function grosorMinimo(p: ParamsRedonda, base: number): number {
  const hundido = (p.reves.trim() ? FONDO_REVES : 0) + (p.acabado === 'grabado' ? p.alturaRelieve : 0);
  return Math.max(base, Math.round((ALMA_MINIMA + hundido) * 10) / 10);
}

/** Rango de las letras en curva: desde lo que se imprime bien hasta lo que deja sitio al centro. */
export function rangoLetraCurva(p: ParamsRedonda) {
  const min = LETRA_MINIMA[p.fuente];
  return { min, max: Math.max(min, Math.round(p.diametro * 0.13 * 2) / 2) };
}

export interface CaraRedonda {
  silueta: Silueta;
  fuente: Fuente;
  fuenteId: FuenteId;
  orilla: Orilla;
  adorno: Adorno;
  textoArriba: string;
  textoAbajo: string;
  alturaLetra: number;
  centro: { tipo: 'texto'; texto: string } | { tipo: 'dibujo'; icono: Icono; imagen: AjustesImagen };
  hundida: boolean;
}

const coma = (n: number) => n.toFixed(1).replace('.', ',');

/** Compone la cara de delante. Todo queda dentro del círculo de la silueta. */
export function componerRedonda(kit: Kit, o: CaraRedonda) {
  const avisos: Aviso[] = [];
  const omitidos = new Set<string>();
  const s = o.silueta;
  // Hundido, el borde se separa del canto para no dejar una pared finísima.
  const margen = o.hundida ? 0.8 : 0;
  const orilla = perfilOrilla(kit, o.orilla, s, margen);
  let libre = s.radioCara - margen - anchoOrilla(o.orilla, s.radioCara) - AIRE;

  // ---- Franja del texto en curva (y de las estrellas) ----
  let subir = 0; // cuánto se desplaza el centro cuando solo hay texto a un lado
  const textos: CrossSection[] = [];
  const adornos: CrossSection[] = [];
  const arriba = o.textoArriba.trim(), abajo = o.textoAbajo.trim();
  const estrellas = o.adorno === 'estrellas';
  if (arriba || abajo || estrellas) {
    // Las tildes y la Ñ suben más que una mayúscula: la franja se ensancha, las letras no encogen.
    const extremos = [arriba, abajo].filter(Boolean).map((t) => kit.extremosTexto(o.fuente, t));
    const alto = o.alturaLetra * Math.max(1, ...extremos.map((e) => e.arriba - e.abajo));
    const radio = libre - alto / 2;
    const linea = (texto: string, lugar: 'arriba' | 'abajo', gradosMax: number): number => {
      if (!texto) return 0;
      const r = kit.textoArco(o.fuente, texto, o.alturaLetra, radio, lugar, gradosMax, o.fuenteId === 'cursiva');
      r.omitidos.forEach((c) => omitidos.add(c));
      if (r.perfil.isEmpty()) return 0;
      textos.push(r.perfil);
      const donde = lugar === 'arriba' ? 'El texto de arriba' : 'El texto de abajo';
      if (r.altura < LETRA_MINIMA[o.fuenteId] - 0.05) {
        avisos.push({ codigo: 'ARCO_PEQUENO', gravedad: 'aviso',
          mensaje: `${donde} es muy largo y las letras quedan muy pequeñas (${coma(r.altura)} mm): pueden salir mal. Escribe menos letras o haz la pieza más grande.` });
      } else if (r.altura < o.alturaLetra * 0.98) {
        avisos.push({ codigo: 'TXT_REDUCIDO', gravedad: 'info',
          mensaje: `${donde} no cabía y lo hemos hecho un poco más pequeño (letras de ${coma(r.altura)} mm).` });
      }
      return r.grados;
    };
    const SEPARACION = 22; // grados libres entre un texto y el otro
    const gAbajo = linea(abajo, 'abajo', arriba ? 130 : 220);
    const gArriba = linea(arriba, 'arriba', gAbajo ? Math.min(240, 360 - 2 * SEPARACION - gAbajo) : 260);

    if (estrellas) {
      // Las puntas de menos de 0,8 mm no se pueden imprimir: se redondean.
      const lado = Math.max(5, o.alturaLetra * 1.15);
      const estrella = kit.icono('estrella', lado).offset(-0.4, 'Round', 2, 24).offset(0.4, 'Round', 2, 24);
      const ancho = (lado / radio) * (180 / Math.PI);
      const poner = (grados: number) => adornos.push(estrella.translate([0, radio]).rotate(grados));
      if (gArriba && gAbajo) {
        // Una a cada lado, en mitad del hueco entre los dos textos.
        const hueco = (360 - gArriba - gAbajo) / 2;
        if (hueco > ancho * 1.25) for (const signo of [1, -1]) poner(signo * (gArriba / 2 + hueco / 2));
      } else {
        // Tres (o las que quepan) en el lado libre.
        const centro = gArriba ? 180 : 0;
        const paso = Math.max(ancho * 1.35, 24);
        const hueco = 360 - gArriba - gAbajo;
        for (const i of hueco > paso * 3 ? [-1, 0, 1] : [0]) poner(centro + i * paso);
      }
    }
    const dentro = radio - alto / 2 - AIRE;
    if (!estrellas && Boolean(gArriba) !== Boolean(gAbajo)) {
      // Con texto a un solo lado, el centro se aparta de él y crece sin tocar las letras de los extremos.
      const medio = ((gArriba + gAbajo) / 2) * (Math.PI / 180);
      const d = Math.min((libre - dentro) / 2, 1 / Math.max(0.01, 1 - Math.cos(Math.min(medio, Math.PI))));
      subir = gArriba ? -d : d;
      libre = dentro + d;
    } else {
      libre = dentro;
    }
  }

  // ---- Laurel y centro ----
  libre = Math.max(2, libre);
  if (o.adorno === 'laurel') {
    adornos.push(perfilLaurel(kit, libre).translate([0, subir]));
    libre *= HUECO_LAUREL;
  }
  let centroTexto = kit.vacio(), centroDibujo = kit.vacio();
  if (o.centro.tipo === 'texto') {
    const r = kit.texto(o.fuente, o.centro.texto, 10);
    r.omitidos.forEach((c) => omitidos.add(c));
    // Tan grande como quepa, con un tope para que un «1» solo no llene la pieza de arriba abajo.
    centroTexto = kit.encajarEnCirculo(r.perfil, libre, (libre * 1.25) / 10).perfil;
  } else {
    if (o.centro.icono === 'imagen') avisos.push(...avisosImagen(o.centro.imagen));
    if (o.centro.icono !== 'imagen' || imagenUtil(o.centro.imagen)) {
      // La imagen se limpia a su tamaño real (trazos de menos de 0,4 mm): por eso se pide ya encajada.
      const { escala } = kit.encajarEnCirculo(perfilDibujo(kit, o.centro, 2 * libre), libre);
      centroDibujo = perfilDibujo(kit, o.centro, 2 * libre * Math.min(1, escala));
    }
  }
  if (omitidos.size) {
    avisos.push({ codigo: 'TXT_OMITIDOS', gravedad: 'aviso',
      mensaje: `Algunos símbolos no se pueden fabricar con esta letra y se han quitado: ${[...omitidos].join(' ')}` });
  }

  const mover = (ps: CrossSection[]) => {
    const llenos = ps.filter((p) => !p.isEmpty());
    return llenos.length ? kit.CS.union(llenos).translate([0, s.cy]).intersect(s.perfil) : kit.vacio();
  };
  const texto = mover([...textos, centroTexto.translate([0, subir])]);
  const dibujo = mover([...adornos, centroDibujo.translate([0, subir])]);
  return { decoracion: kit.CS.union([orilla, texto, dibujo]), detalles: [{ nombre: 'texto', perfil: texto }, { nombre: 'dibujo', perfil: dibujo }], avisos };
}

/** Texto hundido por detrás (hasta 3 líneas), centrado en la cara. */
export function componerReves(kit: Kit, fuente: Fuente, texto: string, s: Silueta): { perfil: CrossSection; avisos: Aviso[] } {
  if (!texto.trim()) return { perfil: kit.vacio(), avisos: [] };
  const avisos: Aviso[] = [];
  const r = kit.texto(fuente, texto, 10);
  if (r.omitidos.length) {
    avisos.push({ codigo: 'TXT_OMITIDOS', gravedad: 'aviso',
      mensaje: `Algunos símbolos de la parte de atrás no se pueden fabricar y se han quitado: ${r.omitidos.join(' ')}` });
  }
  const { perfil, escala } = kit.encajarEnCirculo(r.perfil, s.radioCara - 3, 1);
  if (!perfil.isEmpty() && escala * 10 < LETRA_MINIMA_REVES) {
    avisos.push({ codigo: 'REVES_PEQUENO', gravedad: 'aviso',
      mensaje: `Por detrás hay demasiado texto: las letras quedan muy pequeñas (${coma(escala * 10)} mm). Escribe menos o usa más líneas.` });
  }
  return { perfil: perfil.translate([0, s.cy]), avisos };
}

export interface OpcionesPieza {
  cara: CaraRedonda;
  reves: string;
  grosor: number;
  alturaRelieve: number;
  /** Presilla para colgar: lo que se añade a la silueta y el hueco que la atraviesa. */
  presilla?: { perfil: CrossSection; hueco: CrossSection };
}

/** Construye la pieza entera: base, presilla, cara de delante y texto de atrás. */
export function construirRedonda(kit: Kit, o: OpcionesPieza): Pieza {
  const { silueta, fuente, hundida } = o.cara;
  let solido = kit.extruir(o.presilla ? kit.CS.union([silueta.perfil, o.presilla.perfil]) : silueta.perfil, o.grosor);
  if (o.presilla) solido = kit.ranura(solido, o.presilla.hueco);
  const cara = componerRedonda(kit, o.cara);
  solido = hundida
    ? kit.grabado(solido, cara.decoracion, o.grosor, o.alturaRelieve)
    : kit.relieve(solido, cara.decoracion, o.grosor, o.alturaRelieve);
  const reves = componerReves(kit, fuente, o.reves, silueta);
  solido = kit.grabadoInferior(solido, reves.perfil, FONDO_REVES);
  return { solido, detalles: cara.detalles, avisos: [...cara.avisos, ...reves.avisos] };
}

export { siluetaMedalla };
