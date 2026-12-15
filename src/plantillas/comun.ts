// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Piezas de construcción compartidas por las plantillas con cara decorada (texto + icono). */
import type { CrossSection } from 'manifold-3d';
import type { Forma, Icono, Kit } from '../motor/kit';
import type { Fuente } from '../motor/fuentes';
import type { Aviso } from '../motor/tipos';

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
};

export interface Zona { ancho: number; alto: number; cx: number; cy: number }

export function zonaUtil(forma: Forma, ancho: number, alto: number, margen = 2): Zona {
  const [fw, fh, dy] = ZONA_UTIL[forma];
  return { ancho: Math.max(1, ancho * fw - margen), alto: Math.max(1, alto * fh - margen), cx: 0, cy: alto * dy };
}

export type PosicionIcono = 'izquierda' | 'derecha' | 'arriba';

export interface OpcionesCara {
  zona: Zona;
  fuente: Fuente;
  texto: string;
  alturaLetra: number;
  icono: Icono;
  posicionIcono: PosicionIcono;
}

export interface Cara {
  texto: CrossSection;
  icono: CrossSection;
  avisos: Aviso[];
  alturaLetraReal: number;
}

/** Coloca texto e icono dentro de la zona. Si el texto no cabe, lo reduce y lo comunica. */
export function componerCara(kit: Kit, o: OpcionesCara): Cara {
  const avisos: Aviso[] = [];
  const hayIcono = o.icono !== 'ninguno';
  const hayTexto = o.texto.trim().length > 0;
  const { zona } = o;
  const hueco = 2;

  let cajaTexto = { ...zona };
  let icono = kit.vacio();
  if (hayIcono) {
    if (!hayTexto) {
      const lado = Math.min(zona.ancho, zona.alto);
      icono = kit.icono(o.icono, lado).translate([zona.cx, zona.cy]);
    } else if (o.posicionIcono === 'arriba') {
      const lado = Math.min(zona.alto * 0.5, zona.ancho);
      icono = kit.icono(o.icono, lado).translate([zona.cx, zona.cy + zona.alto / 2 - lado / 2]);
      cajaTexto = { ...zona, alto: zona.alto - lado - hueco, cy: zona.cy - (lado + hueco) / 2 };
    } else {
      const lado = Math.min(zona.alto, zona.ancho * 0.3);
      const signo = o.posicionIcono === 'izquierda' ? -1 : 1;
      icono = kit.icono(o.icono, lado).translate([zona.cx + signo * (zona.ancho / 2 - lado / 2), zona.cy]);
      cajaTexto = { ...zona, ancho: zona.ancho - lado - hueco, cx: zona.cx - signo * (lado + hueco) / 2 };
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
  return { texto, icono, avisos, alturaLetraReal };
}
