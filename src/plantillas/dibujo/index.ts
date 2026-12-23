// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Del dibujo al 3D: un dibujo plano (SVG, PNG…) se convierte en una figura con volumen. */
import {
  anchoMaximoPeana, CANTO, construirFigura, crearPeana, crearPestana, fondoPeana, PESTANA, ponerDePie, RADIO_PEANA, repartir, SIN_GIRO,
  type EstiloVolumen,
} from '../../motor/dibujo3d';
import { cabeceraFigura, decodificarFigura, NIVEL_MAXIMO } from '../../motor/figura';
import type { FuenteId } from '../../motor/fuentes';
import type { Aviso, Pieza, PiezaMontada, Vec2 } from '../../motor/tipos';
import { CONFIG_POR_DEFECTO } from '../../validacion/config';
import { porcentajeFino } from '../../validacion/inspeccionar';
import { LETRA_MINIMA } from '../camiseta';
import { componerCara } from '../comun';
import { OPCIONES_FUENTE, type Plantilla } from '../tipos';
import { EJEMPLOS, type EjemploId } from './ejemplos';

export const NOMBRES_EJEMPLOS: Record<EjemploId, string> = { gato: 'Gato', dinosaurio: 'Dinosaurio', robot: 'Robot', pulpo: 'Pulpo',
  unicornio: 'Unicornio', buho: 'Búho', tortuga: 'Tortuga', pez: 'Pez', mariposa: 'Mariposa', astronauta: 'Astronauta', cohete: 'Cohete', coche: 'Coche',
};

export interface ParamsDibujo {
  /** Dibujo en texto (motor/figura.ts); vacío = no se ha podido leer. */
  figura: string;
  rellenar: boolean;
  estilo: EstiloVolumen;
  volumen: number;
  grosor: number;
  /** Altura de cada color del dibujo: un dígito (0-4) por color. */
  alturas: string;
  /** Colores que van con el segundo filamento: un dígito (0/1) por color. */
  segundo: string;
  escalon: number;
  /** Una pieza plana por detrás, o dos mitades que se pegan. */
  caras: 'una' | 'dos';
  peana: boolean;
  /** Nombre en la peana (también da nombre al archivo). */
  texto: string;
  fuente: FuenteId;
  /** Lado mayor del dibujo (mm). */
  tamano: number;
}

const RELIEVE_NOMBRE = 0.8;
/** Grosor de la capa del segundo color (mm). No coincide con ningún escalón: si coincidiera, las dos partes se rozarían. */
const PIEL_SEGUNDO = 1.3;
const TAMANO = { min: 40, max: 150 };
/** Se deja un margen respecto a la cama para la falda o el borde que añade el laminador. */
const CAMA = Math.min(CONFIG_POR_DEFECTO.cama.x, CONFIG_POR_DEFECTO.cama.y) - 6;

const cabecera = (p: ParamsDibujo) => cabeceraFigura(p.figura) ?? cabeceraFigura(EJEMPLOS.gato.codigo)!;
const altoPeana = (p: ParamsDibujo) => (p.texto.trim() ? 12 : 8);
const variosColores = (p: ParamsDibujo) => cabecera(p).colores.length > 1;
/** ¿Hay huecos que cerrar? Si no, el interruptor no haría nada. */
const conHuecos = (p: ParamsDibujo) => {
  const f = decodificarFigura(p.figura);
  return f !== null && f.llena.some((v, i) => (v >= 128) !== (f.calada[i] >= 128));
};
const conEscalones = (p: ParamsDibujo) => p.estilo !== 'liso' && variosColores(p);

/** Medidas del dibujo (sin pestaña) con un tamaño dado. */
function medidas(p: ParamsDibujo, tamano: number): Vec2 {
  const c = cabecera(p), s = tamano / Math.max(c.ancho, c.alto);
  return [c.ancho * s, c.alto * s];
}
const volumenMaximo = (p: ParamsDibujo, tamano: number) => Math.max(4, Math.min(30, Math.round(Math.min(...medidas(p, tamano)) * 0.35)));

/** ¿Caben en la cama todas las piezas, en el peor caso, con este tamaño? */
function cabe(p: ParamsDibujo, tamano: number): boolean {
  const [w, h] = medidas(p, tamano);
  const caja: Vec2 = [Math.max(w, 12) + 1, h + (p.peana ? PESTANA.largo : 0) + 1];
  const profundidad = (p.estilo === 'inflado' ? CANTO + volumenMaximo(p, tamano) : 12) + NIVEL_MAXIMO * 2;
  const peana: Vec2 | undefined = p.peana
    ? [anchoMaximoPeana(w), fondoPeana(h, profundidad * (p.caras === 'dos' ? 2 : 1)) + 2 * RELIEVE_NOMBRE] : undefined;
  const r = repartir(p.caras === 'dos' ? [caja, caja] : [caja], peana);
  return Math.max(r.ancho, r.alto) <= CAMA;
}
function tamanoMaximo(p: ParamsDibujo): number {
  let t = TAMANO.max;
  while (t > TAMANO.min && !cabe(p, t)) t -= 5;
  return t;
}

export const dibujo: Plantilla<ParamsDibujo> = {
  id: 'dibujo',
  version: 1,
  nombre: 'Del dibujo al 3D',
  nombreCorto: 'Dibujo 3D',
  descripcion: 'Sube un dibujo plano y conviértelo en una figura con volumen.',
  anguloArista: 60,
  partesColor: { base: 'figura', detalle: 'detalles', repartido: true },
  valoresIniciales: {
    figura: EJEMPLOS.gato.codigo, rellenar: EJEMPLOS.gato.rellenar,
    estilo: 'inflado', volumen: 12, grosor: 5,
    alturas: EJEMPLOS.gato.alturas, segundo: EJEMPLOS.gato.segundo, escalon: 1,
    caras: 'una', peana: true, texto: '', fuente: 'redonda', tamano: 70,
  },
  campos: [
    { clave: 'figura', tipo: 'figura', etiqueta: 'Tu dibujo', grupo: 'decoracion', recolocarVista: true,
      claveAlturas: 'alturas', claveSegundo: 'segundo', claveRellenar: 'rellenar' },
    { clave: 'rellenar', tipo: 'interruptor', etiqueta: 'Cerrar los huecos del dibujo', grupo: 'decoracion', visible: conHuecos },
    { clave: 'estilo', tipo: 'opcion', etiqueta: '¿Cómo le damos volumen?', grupo: 'volumen', opciones: [
      { valor: 'inflado', etiqueta: 'Inflado' }, { valor: 'pisos', etiqueta: 'Por pisos' }, { valor: 'liso', etiqueta: 'Liso' }] },
    { clave: 'volumen', tipo: 'numero', etiqueta: 'Cuánto se infla', unidad: 'mm', paso: 1, grupo: 'volumen', visible: (p) => p.estilo === 'inflado' },
    { clave: 'grosor', tipo: 'numero', etiqueta: 'Grosor', unidad: 'mm', paso: 0.5, grupo: 'volumen', visible: (p) => p.estilo !== 'inflado' },
    { clave: 'caras', tipo: 'opcion', etiqueta: '¿Y por detrás?', grupo: 'volumen', recolocarVista: true, opciones: [
      { valor: 'una', etiqueta: 'Plano (una pieza)' }, { valor: 'dos', etiqueta: 'Con volumen (dos mitades)' }] },
    { clave: 'alturas', tipo: 'zonas', etiqueta: 'Los colores de tu dibujo', grupo: 'zonas', visible: variosColores,
      claveFigura: 'figura', claveSegundo: 'segundo', conAlturas: (p) => p.estilo !== 'liso' },
    { clave: 'escalon', tipo: 'numero', etiqueta: 'Cuánto sube cada escalón', unidad: 'mm', paso: 0.2, grupo: 'zonas', visible: conEscalones },
    { clave: 'peana', tipo: 'interruptor', etiqueta: 'Con peana, para ponerlo de pie', grupo: 'montaje', recolocarVista: true },
    { clave: 'texto', tipo: 'texto', etiqueta: 'Nombre en la peana', maxLongitud: 14, grupo: 'montaje', visible: (p) => p.peana },
    { clave: 'fuente', tipo: 'opcion', etiqueta: 'Tipo de letra', opciones: OPCIONES_FUENTE, grupo: 'montaje', visible: (p) => p.peana && p.texto.trim() !== '' },
    { clave: 'tamano', tipo: 'numero', etiqueta: 'Tamaño del dibujo', unidad: 'mm', paso: 1, grupo: 'medidas', recolocarVista: true },
  ],
  rangos: (p) => ({
    tamano: { min: TAMANO.min, max: tamanoMaximo(p) },
    volumen: { min: 3, max: volumenMaximo(p, p.tamano) },
    grosor: { min: 3, max: 12 },
    escalon: { min: 0.6, max: 2 },
  }),
  // Al crecer, la figura se infla en la misma proporción.
  alCambiar: (clave, p, anterior) => (clave === 'tamano' ? { volumen: Math.round((p.volumen * p.tamano) / anterior.tamano) } : {}),
  fuentesNecesarias: (p) => [p.fuente],
  nombreSinTexto: (p) => {
    const id = (Object.keys(EJEMPLOS) as EjemploId[]).find((e) => EJEMPLOS[e].codigo === p.figura);
    return id ? NOMBRES_EJEMPLOS[id] : 'Mi dibujo';
  },
  instrucciones: (p) => [
    ...(p.caras === 'dos' ? ['Junta las dos mitades por la cara plana y pégalas. Pide ayuda para usar el pegamento.'] : []),
    ...(p.peana ? ['Mete la pestaña de abajo en la ranura de la peana. Si va dura, lija un poco la pestaña.'] : []),
  ],
  build(p, { kit, fuente }): Pieza {
    const avisos: Aviso[] = [];
    const leida = decodificarFigura(p.figura);
    if (!leida) avisos.push({ codigo: 'FIG_ROTA', gravedad: 'aviso', mensaje: 'No hemos podido leer tu dibujo. Mientras, te enseñamos un gato: vuelve a subir el tuyo.' });
    const f = leida ?? decodificarFigura(EJEMPLOS.gato.codigo)!;
    const alturas = leida ? p.alturas : EJEMPLOS.gato.alturas;
    const fig = construirFigura(kit, f, { ...p, alturas, segundo: leida ? p.segundo : EJEMPLOS.gato.segundo });

    if (fig.preparada.puentes > 0) {
      avisos.push({ codigo: 'FIG_PUENTES', gravedad: 'info', mensaje: 'Tu dibujo tenía partes sueltas. Las hemos unido con un puentecito para que salga entero.' });
    }
    if (f.llena.every((v) => v >= 128)) {
      avisos.push({ codigo: 'FIG_LLENA', gravedad: 'aviso', mensaje: 'Tu dibujo ocupa todo el cuadro y sale un rectángulo. Usa uno sin fondo (transparente).' });
    }
    if (porcentajeFino(fig.silueta, 2) > 3) {
      avisos.push({ codigo: 'FIG_FINA', gravedad: 'aviso', mensaje: 'Hay partes muy finas que se pueden romper. Haz la figura más grande o usa un dibujo más gordito.' });
    }
    const detalles = [{ nombre: 'dibujo', perfil: fig.relieve }];

    // ---- Piezas tumbadas, con el origen en la esquina de abajo del dibujo ----
    const dos = p.caras === 'dos';
    const grosorPestana = dos ? PESTANA.grosorMitad : PESTANA.grosor;
    const pestana = p.peana ? crearPestana(kit, fig.silueta, fig.delante.boundingBox().min[1]) : null;
    const lengua = pestana && kit.extruir(pestana.perfil, grosorPestana);
    const delante = lengua ? fig.delante.add(lengua) : fig.delante;
    const mitad = dos ? fig.detras() : null;
    const detras = mitad && lengua ? mitad.add(lengua.mirror([1, 0, 0])) : mitad;
    const profundidad = delante.boundingBox().max[2] + (detras ? detras.boundingBox().max[2] : 0);
    const peana = pestana && crearPeana(kit, {
      silueta: fig.silueta, pestana, profundidad, dosMitades: dos, alto: altoPeana(p),
      grosorPestana: grosorPestana * (dos ? 2 : 1),
    });

    // ---- Nombre en el frente de la peana ----
    let solidoPeana = peana?.solido ?? null;
    let nombre = null;
    if (peana && p.texto.trim()) {
      const cara = componerCara(kit, {
        zona: { ancho: peana.ancho - 2 * RADIO_PEANA, alto: peana.alto - 3, cx: 0, cy: peana.alto / 2 },
        fuente: fuente(p.fuente), texto: p.texto, alturaLetra: Math.max(6.5, LETRA_MINIMA[p.fuente]), icono: 'ninguno', posicionIcono: 'izquierda',
      });
      const conNombre = kit.relieveDePie(peana.solido, cara.texto, peana.hinchado(RELIEVE_NOMBRE));
      nombre = conNombre.subtract(peana.hinchado(0));
      solidoPeana = conNombre;
      avisos.push(...cara.avisos);
      detalles.push({ nombre: 'texto', perfil: cara.texto });
    }

    // ---- Reparto en la cama ----
    const piezas = [delante, detras, solidoPeana].filter((s) => s !== null);
    const cajas = piezas.map((s) => s.boundingBox());
    const tamanos = cajas.map((b): Vec2 => [b.max[0] - b.min[0], b.max[1] - b.min[1]]);
    const reparto = peana ? repartir(tamanos.slice(0, -1), tamanos.at(-1)) : repartir(tamanos);
    const mover = reparto.centros.map(([x, y], i): [number, number, number] =>
      [x - (cajas[i].min[0] + cajas[i].max[0]) / 2, y - (cajas[i].min[1] + cajas[i].max[1]) / 2, 0]);
    const colocadas = piezas.map((s, i) => s.translate(mover[i]));
    kit.segundoColorPiel(colocadas[0], fig.segundo.translate([mover[0][0], mover[0][1]]), PIEL_SEGUNDO);
    if (nombre) kit.segundoColorEn(nombre.translate(mover.at(-1)!));

    // ---- Cómo queda montado ----
    let montaje: PiezaMontada[] | undefined;
    if (peana || detras) {
      const caja = (i: number): PiezaMontada['caja'] => {
        const [x, y] = reparto.centros[i], [w, h] = tamanos[i];
        return [x - w / 2 - 1, y - h / 2 - 1, x + w / 2 + 1, y + h / 2 + 1];
      };
      const b = fig.silueta.bounds();
      const eje = pestana?.x ?? (b.min[0] + b.max[0]) / 2;
      const suelo = pestana?.suelo ?? b.min[1];
      const [rx, ry] = peana?.ranura ?? [0, 0];
      const z = peana?.alto ?? 0;
      montaje = [ponerDePie(caja(0), [eje + mover[0][0], suelo + mover[0][1]], { x: rx, z, plano: dos ? ry : ry + grosorPestana / 2 }, 'delante')];
      if (detras) montaje.push(ponerDePie(caja(1), [-eje + mover[1][0], suelo + mover[1][1]], { x: rx, z, plano: ry }, 'detras'));
      if (peana) {
        const m = mover.at(-1)!;
        montaje.push({ caja: caja(piezas.length - 1), giro: SIN_GIRO, mover: [-m[0], -m[1], 0] });
      }
    }
    return { solido: kit.M.union(colocadas), detalles, avisos, piezasEsperadas: piezas.length, montaje };
  },
};

