// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Muñeco por piezas: se elige un personaje y se le cambia la cabeza, la cara, el pelo, la ropa… */
import type { CrossSection } from 'manifold-3d';
import type { Icono } from '../../motor/formas';
import type { FuenteId } from '../../motor/fuentes';
import type { Kit } from '../../motor/kit';
import {
  BOCAS, BRAZOS, CABEZAS, CUERPOS, ESPALDAS, GORROS, NARICES, OJOS, OREJAS, PECHOS, PEINADOS, PERSONAJES, SUELOS, TEMAS_PERSONAJE,
  type Personaje, type PiezasMuneco, type Suelo,
} from '../../motor/munecos/catalogo';
import { linea } from '../../motor/munecos/base';
import { construirMuneco, tallerMuneco, type Objeto } from '../../motor/munecos';
import { construirPeana, RELIEVE_TROFEO } from '../../motor/trofeos';
import type { Aviso } from '../../motor/tipos';
import { ajustesImagen, avisosImagen, componerCara, perfilDibujo, RANGO_NIVEL_IMAGEN, VALORES_IMAGEN, type ConImagen } from '../comun';
import { OPCIONES_ICONO_CENTRO } from '../redondas';
import { OPCIONES_FUENTE, type Plantilla } from '../tipos';

export interface ParamsMuneco extends PiezasMuneco, ConImagen {
  personaje: Personaje;
  letraPecho: string;
  /** Lo que lleva en las manos. */
  objeto: 'cartel' | 'dibujo';
  textoCartel: string;
  /** Dibujo del pecho o de lo que lleva en las manos. */
  icono: Icono;
  suelo: Suelo;
  /** Nombre en la peana (también da nombre al archivo). */
  texto: string;
  fuente: FuenteId;
  anilla: boolean;
  altura: number;
}

const LISTA: readonly { valor: Personaje; etiqueta: string; tema: string; piezas: PiezasMuneco; icono?: Icono }[] = PERSONAJES;
const personaje = (id: Personaje) => LISTA.find((p) => p.valor === id)!;
const piezasDe = (id: Personaje): PiezasMuneco => personaje(id).piezas;
/** Las tarjetas de personajes, agrupadas por tema. */
const OPCIONES_PERSONAJE = TEMAS_PERSONAJE.flatMap((t) => LISTA.filter((p) => p.tema === t).map(({ valor, etiqueta, tema }) => ({ valor, etiqueta, tema })));
const sujeta = (p: ParamsMuneco) => p.brazos === 'sujeta';
const conDibujo = (p: ParamsMuneco) => (sujeta(p) ? p.objeto === 'dibujo' : p.pecho === 'dibujo');

/** Dibujo del pecho que no depende de ningún texto ni imagen. */
function dibujoFijo(kit: Kit, id: ParamsMuneco['pecho'], { ancho, alto }: { ancho: number; alto: number }): CrossSection {
  switch (id) {
    case 'botones': return kit.CS.union([-1, 0, 1].map((i) => kit.circulo(0.1 * alto, 0, i * 0.34 * alto)));
    case 'barriga': return kit.circulo(1).scale([0.46 * ancho, 0.54 * alto]).translate([0, -0.12 * alto]);
    case 'panel': {
      const g = Math.max(1, 0.07 * alto);
      const marco = kit.rectanguloRedondeado(ancho, 0.9 * alto, 0.12 * alto);
      const mandos = kit.CS.union([
        kit.circulo(0.12 * alto, -0.27 * ancho, 0.16 * alto), kit.circulo(0.12 * alto, 0.02 * ancho, 0.16 * alto),
        kit.rectanguloRedondeado(0.12 * ancho, 0.26 * alto, 0.5).translate([0.3 * ancho, 0.16 * alto]),
        kit.rectanguloRedondeado(0.68 * ancho, Math.max(1, 0.13 * alto), 0.5).translate([0, -0.19 * alto]),
      ]);
      return marco.subtract(marco.offset(-g, 'Round', 2, 24)).add(mandos);
    }
    case 'pajarita': return kit.CS.union([
      ...[-1, 1].map((s) => kit.poligono([[0, 0.36 * alto], [s * 0.42 * ancho, 0.54 * alto], [s * 0.42 * ancho, 0.18 * alto]]).offset(0.03 * alto, 'Round', 2, 16)),
      kit.circulo(0.11 * alto, 0, 0.36 * alto), kit.circulo(0.08 * alto, 0, -0.02 * alto), kit.circulo(0.08 * alto, 0, -0.34 * alto),
    ]);
    case 'rayas': return kit.CS.union([-1, 0, 1].map((i) => kit.rectanguloRedondeado(1.25 * ancho, 0.17 * alto, 0.5).translate([0, i * 0.36 * alto])));
    case 'huesos': {
      const g = Math.max(1, 0.1 * alto);
      const costillas = [0.38, 0.08, -0.22].flatMap((y, i) => [-1, 1].map((s) =>
        linea(kit, [[0, y * alto], [s * 0.3 * ancho, (y + 0.03) * alto], [s * (0.5 - 0.06 * i) * ancho, (y - 0.1) * alto]], g)));
      return kit.CS.union([linea(kit, [[0, 0.5 * alto], [0, -0.5 * alto]], g), ...costillas]);
    }
    default: return kit.vacio();
  }
}

/** Medidas de la peana para que quepan los pies, la capa y la cola (mm). */
export function medidasPeana(suelo: Exclude<Suelo, 'ninguna'>, altura: number) {
  return { ancho: Math.round(suelo === 'redonda' ? 0.7 * altura + 4 : 0.8 * altura + 5), alto: Math.max(10, Math.round(altura * 0.13)) };
}

export const muneco: Plantilla<ParamsMuneco> = {
  id: 'muneco',
  version: 1,
  nombre: 'Mi muñeco',
  nombreCorto: 'Muñeco',
  descripcion: 'Un personaje inventado por ti: elige su cabeza, su cara, su ropa y lo que lleva.',
  dePie: true,
  partesColor: { base: 'figura', detalle: 'pelo y los detalles' },
  colorPrincipal: 'base',
  alAzar: ['cabeza', 'orejas', 'ojos', 'nariz', 'boca', 'peinado', 'gorro', 'cuerpo', 'brazos', 'objeto', 'pecho', 'espalda', 'icono'],
  valoresIniciales: {
    personaje: 'peque', ...piezasDe('peque'),
    letraPecho: 'A', objeto: 'dibujo', textoCartel: '¡HOLA!', icono: 'corazon', ...VALORES_IMAGEN,
    suelo: 'ninguna', texto: '', fuente: 'redonda', anilla: false, altura: 80,
  },
  campos: [
    { clave: 'personaje', tipo: 'opcion', muestras: 'personaje', etiqueta: 'Elige un personaje para empezar', grupo: 'personaje', opciones: OPCIONES_PERSONAJE, recolocarVista: true },
    { clave: 'cabeza', tipo: 'opcion', muestras: 'cabeza', etiqueta: 'Forma de la cabeza', grupo: 'cabeza', opciones: CABEZAS },
    { clave: 'orejas', tipo: 'opcion', muestras: 'orejas', etiqueta: 'Orejas y otras cosas', grupo: 'cabeza', opciones: OREJAS },
    { clave: 'ojos', tipo: 'opcion', muestras: 'ojos', etiqueta: 'Ojos', grupo: 'cara', opciones: OJOS },
    { clave: 'nariz', tipo: 'opcion', muestras: 'nariz', etiqueta: 'Nariz', grupo: 'cara', opciones: NARICES },
    { clave: 'boca', tipo: 'opcion', muestras: 'boca', etiqueta: 'Boca', grupo: 'cara', opciones: BOCAS },
    { clave: 'peinado', tipo: 'opcion', muestras: 'peinado', etiqueta: 'Peinado', grupo: 'pelo', opciones: PEINADOS },
    { clave: 'gorro', tipo: 'opcion', muestras: 'gorro', etiqueta: 'En la cabeza', grupo: 'pelo', opciones: GORROS },
    { clave: 'cuerpo', tipo: 'opcion', muestras: 'cuerpo', etiqueta: 'Cuerpo', grupo: 'cuerpo', opciones: CUERPOS },
    { clave: 'brazos', tipo: 'opcion', muestras: 'brazos', etiqueta: 'Brazos', grupo: 'cuerpo', opciones: BRAZOS },
    { clave: 'espalda', tipo: 'opcion', muestras: 'espalda', etiqueta: 'En la espalda', grupo: 'cuerpo', opciones: ESPALDAS },
    { clave: 'pecho', tipo: 'opcion', muestras: 'pecho', etiqueta: 'En el pecho', grupo: 'adornos', opciones: PECHOS, visible: (p) => !sujeta(p) },
    { clave: 'letraPecho', tipo: 'texto', etiqueta: 'Letra o número del pecho', maxLongitud: 2, grupo: 'adornos', visible: (p) => !sujeta(p) && p.pecho === 'letra' },
    { clave: 'objeto', tipo: 'opcion', muestras: 'objeto', etiqueta: '¿Qué lleva en las manos?', grupo: 'adornos', visible: sujeta, opciones: [
      { valor: 'dibujo', etiqueta: 'Un dibujo' }, { valor: 'cartel', etiqueta: 'Un cartel' }] },
    { clave: 'textoCartel', tipo: 'texto', etiqueta: 'Palabra del cartel', maxLongitud: 8, grupo: 'adornos', visible: (p) => sujeta(p) && p.objeto === 'cartel' },
    { clave: 'icono', tipo: 'opcion', etiqueta: 'Dibujo', opciones: OPCIONES_ICONO_CENTRO, grupo: 'adornos', visible: conDibujo },
    { clave: 'imagen', tipo: 'imagen', etiqueta: 'Mi imagen', grupo: 'adornos', claveNivel: 'nivelImagen', claveInvertir: 'imagenAlReves', visible: (p) => conDibujo(p) && p.icono === 'imagen' },
    { clave: 'suelo', tipo: 'opcion', muestras: 'suelo', etiqueta: 'Peana (el suelo que pisa)', grupo: 'peana', opciones: SUELOS, recolocarVista: true },
    { clave: 'texto', tipo: 'texto', etiqueta: 'Nombre del muñeco', maxLongitud: 12, grupo: 'peana', visible: (p) => p.suelo !== 'ninguna' },
    { clave: 'fuente', tipo: 'opcion', etiqueta: 'Tipo de letra', opciones: OPCIONES_FUENTE, grupo: 'peana', visible: (p) => p.suelo !== 'ninguna' },
    { clave: 'altura', tipo: 'numero', etiqueta: 'Altura sin contar gorro ni orejas', unidad: 'mm', paso: 1, grupo: 'medidas', recolocarVista: true },
    { clave: 'anilla', tipo: 'interruptor', etiqueta: 'Aro arriba para colgarlo', grupo: 'medidas' },
  ],
  rangos: () => ({ altura: { min: 50, max: 110 }, nivelImagen: RANGO_NIVEL_IMAGEN }),
  // Elegir un personaje cambia todas las piezas; después se retocan una a una.
  alCambiar: (clave, p) => (clave === 'personaje'
    ? { ...piezasDe(p.personaje), icono: personaje(p.personaje).icono ?? p.icono }
    : {}),
  fuentesNecesarias: (p) => [...new Set<FuenteId>(['redonda', p.fuente])],
  build(p, { kit, fuente }) {
    const avisos: Aviso[] = [];
    const H = p.altura;
    const { relieve } = tallerMuneco(kit, H);
    if (conDibujo(p) && p.icono === 'imagen') avisos.push(...avisosImagen(ajustesImagen(p)));
    const dibujo = (tamano: number) => perfilDibujo(kit, { icono: p.icono, imagen: ajustesImagen(p) }, tamano);
    /** Texto del pecho o del cartel: ocupa todo el sitio que hay. */
    const escribir = (texto: string, ancho: number, alto: number) => {
      const c = componerCara(kit, { zona: { ancho, alto, cx: 0, cy: 0 }, fuente: fuente('redonda'), texto, alturaLetra: alto, icono: 'ninguno', posicionIcono: 'izquierda' });
      avisos.push(...c.avisos.filter((a) => a.codigo !== 'TXT_REDUCIDO'));
      return c.texto;
    };

    let objeto: Objeto | null = null;
    if (sujeta(p)) {
      if (p.objeto === 'cartel') {
        const [w, h] = [0.44 * H, 0.19 * H];
        objeto = { silueta: kit.rectanguloRedondeado(w, h, 0.03 * H), dibujo: escribir(p.textoCartel, w - 0.05 * H, h - 0.05 * H) };
      } else {
        const d = dibujo(0.23 * H);
        // La silueta rellena los huecos del dibujo y deja un borde alrededor.
        const borde = Math.max(1, 0.018 * H);
        const llena = d.isEmpty() ? kit.circulo(0.11 * H) : kit.CS.union(d.offset(borde, 'Round', 2, 32).toPolygons().map((c) => kit.poligono(c)));
        objeto = { silueta: p.icono === 'imagen' ? kit.CS.hull([llena]) : llena, dibujo: d };
      }
    }
    const m = construirMuneco(kit, {
      ...p, altura: H, objeto,
      dibujoPecho: (sitio) => {
        if (p.pecho === 'letra') return escribir(p.letraPecho, sitio.ancho, 0.72 * sitio.alto);
        if (p.pecho === 'dibujo') return dibujo(0.9 * Math.min(sitio.ancho, sitio.alto));
        return dibujoFijo(kit, p.pecho, sitio);
      },
    });
    const detalles = [{ nombre: 'dibujo', perfil: m.perfil }];
    if (objeto) detalles.push({ nombre: p.objeto === 'cartel' ? 'texto' : 'dibujo', perfil: objeto.dibujo });
    if (p.suelo === 'ninguna') {
      kit.pintar(m.detalle);
      return { solido: m.solido, detalles, avisos };
    }

    // ---- Peana con el nombre ----
    const { ancho, alto } = medidasPeana(p.suelo, H);
    const peana = construirPeana(kit, p.suelo, ancho, alto);
    const { frente } = peana;
    const c = componerCara(kit, {
      zona: { ancho: frente.ancho, alto: frente.z1 - frente.z0 - 1.6, cx: 0, cy: (frente.z0 + frente.z1) / 2 },
      fuente: fuente(p.fuente), texto: p.texto, alturaLetra: 0.6 * alto, icono: 'ninguno', posicionIcono: 'izquierda',
    });
    avisos.push(...c.avisos.filter((a) => a.codigo !== 'TXT_REDUCIDO'));
    detalles.push({ nombre: 'texto', perfil: c.texto });
    let base = peana.solido;
    if (!c.texto.isEmpty()) {
      const nombre = kit.parcheDePie(c.texto, peana.cuerpo(Math.min(RELIEVE_TROFEO, relieve)), peana.cuerpo(-0.8));
      kit.pintar(nombre);
      base = base.add(nombre);
    }
    // Los pies se hunden una pizca en la peana para que todo sea una sola pieza.
    const sube = alto - 0.02;
    kit.pintar(m.detalle.translate([0, 0, sube]).trimByPlane([0, 0, 1], alto));
    return { solido: base.add(m.solido.translate([0, 0, sube])), detalles, avisos };
  },
};
