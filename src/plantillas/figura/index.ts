// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Figuras geométricas: una sola o hasta tres apiladas, con su cara si se quiere. */
import { apilar, giroMaximo, RETORCIBLES, type CuerpoGeometrico, type Piso } from '../../motor/figuras';
import type { Aviso } from '../../motor/tipos';
import { construirCara } from '../../motor/munecos/cabeza';
import { tallerMuneco } from '../../motor/munecos';
import { BOCAS, OJOS, type Boca, type Ojos } from '../../motor/munecos/catalogo';
import type { Campo, Plantilla } from '../tipos';

type Modelo = 'libre' | 'cohete' | 'nieve' | 'casa' | 'arbol' | 'faro' | 'seta' | 'torre'
  | 'castillo' | 'tarta' | 'lapiz' | 'huevo' | 'ovni' | 'joya' | 'tornillo';

export interface ParamsFigura {
  modelo: Modelo;
  pisos: '1' | '2' | '3';
  forma1: CuerpoGeometrico; ancho1: number; alto1: number;
  forma2: CuerpoGeometrico; ancho2: number; alto2: number;
  forma3: CuerpoGeometrico; ancho3: number; alto3: number;
  /** Grados que se retuercen las figuras con esquinas. */
  giro: number;
  cara: boolean;
  ojos: Ojos;
  boca: Boca;
}

const OPCIONES_CUERPO = [
  { valor: 'cubo', etiqueta: 'Cubo' }, { valor: 'cilindro', etiqueta: 'Cilindro' }, { valor: 'esfera', etiqueta: 'Esfera' },
  { valor: 'cono', etiqueta: 'Cono' }, { valor: 'piramide', etiqueta: 'Pirámide' }, { valor: 'hexagono', etiqueta: 'Prisma' },
  { valor: 'estrella', etiqueta: 'Estrella' }, { valor: 'cupula', etiqueta: 'Cúpula' },
  { valor: 'huevo', etiqueta: 'Huevo' }, { valor: 'barril', etiqueta: 'Barril' }, { valor: 'gema', etiqueta: 'Gema' },
  { valor: 'triangulo', etiqueta: 'Triángulo' }, { valor: 'flor', etiqueta: 'Flor' }, { valor: 'engranaje', etiqueta: 'Engranaje' },
] as const;

type Trio = [CuerpoGeometrico, number, number];
/** Ideas para empezar: cada una rellena los pisos. */
const MODELOS: Record<Exclude<Modelo, 'libre'>, { pisos: Trio[]; giro?: number; cara?: boolean }> = {
  cohete: { pisos: [['cono', 44, 18], ['cilindro', 26, 40], ['cono', 26, 26]] },
  nieve: { pisos: [['esfera', 48, 40], ['esfera', 38, 31], ['esfera', 30, 27]], cara: true },
  casa: { pisos: [['cubo', 40, 30], ['piramide', 50, 26]] },
  arbol: { pisos: [['cilindro', 16, 16], ['cono', 50, 32], ['cono', 38, 34]] },
  faro: { pisos: [['cono', 46, 60], ['cilindro', 26, 12], ['cupula', 24, 13]] },
  seta: { pisos: [['cilindro', 24, 30], ['cupula', 56, 28]] },
  torre: { pisos: [['cubo', 44, 36], ['hexagono', 36, 30], ['estrella', 30, 24]], giro: 45 },
  castillo: { pisos: [['cilindro', 40, 46], ['engranaje', 48, 12], ['cono', 34, 34]] },
  tarta: { pisos: [['flor', 60, 20], ['flor', 44, 18], ['flor', 28, 16]] },
  lapiz: { pisos: [['cilindro', 24, 12], ['hexagono', 25, 58], ['cono', 22, 24]] },
  huevo: { pisos: [['huevo', 46, 58]], cara: true },
  ovni: { pisos: [['cono', 40, 18], ['barril', 72, 14], ['cupula', 38, 20]] },
  joya: { pisos: [['cilindro', 34, 10], ['gema', 50, 42]] },
  tornillo: { pisos: [['cilindro', 44, 12], ['engranaje', 28, 56]], giro: 90 },
};

const numeroPisos = (p: ParamsFigura) => Number(p.pisos);
const conEsquinas = (p: ParamsFigura) => pisosDe(p).some(({ forma }) => RETORCIBLES.has(forma));
const pisosDe = (p: ParamsFigura): Piso[] => [
  { forma: p.forma1, ancho: p.ancho1, alto: p.alto1 }, { forma: p.forma2, ancho: p.ancho2, alto: p.alto2 }, { forma: p.forma3, ancho: p.ancho3, alto: p.alto3 },
].slice(0, numeroPisos(p));

const camposPiso = (n: 1 | 2 | 3): Campo<ParamsFigura>[] => {
  const visible = (p: ParamsFigura) => numeroPisos(p) >= n;
  const grupo = `piso${n}` as const;
  return [
    { clave: `forma${n}`, tipo: 'opcion', muestras: 'figura', etiqueta: '¿Qué figura es?', opciones: OPCIONES_CUERPO, grupo, visible, recolocarVista: true },
    { clave: `ancho${n}`, tipo: 'numero', etiqueta: 'Ancho', unidad: 'mm', paso: 1, grupo, visible },
    { clave: `alto${n}`, tipo: 'numero', etiqueta: 'Alto', unidad: 'mm', paso: 1, grupo, visible },
  ];
};

export const figura: Plantilla<ParamsFigura> = {
  id: 'figura',
  version: 1,
  nombre: 'Mi figura',
  nombreCorto: 'Figura',
  descripcion: 'Cubos, esferas, conos… solos o uno encima de otro.',
  dePie: true,
  partesColor: { base: 'parte principal', detalle: 'resto' },
  colorPrincipal: 'base',
  sinSegundoColor: 'Para usar el segundo color, pon al menos dos figuras, una encima de otra, o ponle cara.',
  alAzar: ['pisos', 'forma1', 'ancho1', 'alto1', 'forma2', 'ancho2', 'alto2', 'forma3', 'ancho3', 'alto3', 'giro', 'cara', 'ojos', 'boca'],
  valoresIniciales: {
    modelo: 'cohete', pisos: '3',
    forma1: 'cono', ancho1: 44, alto1: 18, forma2: 'cilindro', ancho2: 26, alto2: 40, forma3: 'cono', ancho3: 26, alto3: 26,
    giro: 0, cara: false, ojos: 'brillantes', boca: 'sonrisa',
  },
  campos: [
    { clave: 'modelo', tipo: 'opcion', muestras: 'modelo', etiqueta: 'Elige una idea para empezar', grupo: 'idea', recolocarVista: true, opciones: [
      { valor: 'cohete', etiqueta: 'Cohete' }, { valor: 'nieve', etiqueta: 'Muñeco de nieve' }, { valor: 'casa', etiqueta: 'Casa' }, { valor: 'arbol', etiqueta: 'Árbol' },
      { valor: 'faro', etiqueta: 'Faro' }, { valor: 'seta', etiqueta: 'Seta' }, { valor: 'torre', etiqueta: 'Torre loca' },
      { valor: 'castillo', etiqueta: 'Castillo' }, { valor: 'tarta', etiqueta: 'Tarta' }, { valor: 'lapiz', etiqueta: 'Lápiz' }, { valor: 'huevo', etiqueta: 'Huevo con cara' },
      { valor: 'ovni', etiqueta: 'Ovni' }, { valor: 'joya', etiqueta: 'Joya' }, { valor: 'tornillo', etiqueta: 'Tornillo' }, { valor: 'libre', etiqueta: 'Empezar con un cubo' }] },
    { clave: 'pisos', tipo: 'opcion', etiqueta: '¿Cuántas figuras, una encima de otra?', grupo: 'idea', recolocarVista: true, opciones: [
      { valor: '1', etiqueta: 'Una' }, { valor: '2', etiqueta: 'Dos' }, { valor: '3', etiqueta: 'Tres' }] },
    ...camposPiso(1), ...camposPiso(2), ...camposPiso(3),
    { clave: 'giro', tipo: 'numero', etiqueta: 'Retorcer (en grados)', paso: 5, grupo: 'efectos', visible: conEsquinas },
    { clave: 'cara', tipo: 'interruptor', etiqueta: 'Ponerle cara a la figura de arriba', grupo: 'efectos' },
    { clave: 'ojos', tipo: 'opcion', muestras: 'ojos', etiqueta: 'Ojos', opciones: OJOS, grupo: 'efectos', visible: (p) => p.cara },
    { clave: 'boca', tipo: 'opcion', muestras: 'boca', etiqueta: 'Boca', opciones: BOCAS, grupo: 'efectos', visible: (p) => p.cara },
  ],
  rangos: () => {
    const ancho = { min: 12, max: 80 }, alto = { min: 8, max: 58 };
    return { ancho1: ancho, alto1: { min: 8, max: 60 }, ancho2: ancho, alto2: alto, ancho3: ancho, alto3: alto, giro: { min: 0, max: 90 } };
  },
  alCambiar: (clave, p) => {
    if (clave !== 'modelo') return {};
    if (p.modelo === 'libre') return { pisos: '1', forma1: 'cubo', ancho1: 40, alto1: 40, giro: 0, cara: false };
    const m = MODELOS[p.modelo];
    const r: Record<string, unknown> = { pisos: String(m.pisos.length), giro: m.giro ?? 0, cara: m.cara ?? false };
    m.pisos.forEach(([forma, ancho, alto], i) => Object.assign(r, { [`forma${i + 1}`]: forma, [`ancho${i + 1}`]: ancho, [`alto${i + 1}`]: alto }));
    return r as Partial<ParamsFigura>;
  },
  fuentesNecesarias: () => [],
  build(p, { kit }) {
    const avisos: Aviso[] = [];
    const lista = pisosDe(p);
    const { solido: cuerpo, pisos, cortes } = apilar(kit, lista, p.giro);
    if (conEsquinas(p) && lista.some((x) => RETORCIBLES.has(x.forma) && giroMaximo(x) < p.giro)) {
      avisos.push({ codigo: 'GIRO_LIMITADO', gravedad: 'info', mensaje: 'Alguna figura se retuerce un poco menos: es muy baja y las esquinas se caerían al imprimir.' });
    }
    let solido = cuerpo;
    const detalles = [];
    // Sin cara, el corte de color es plano: también sirve para cambiar el filamento a mano.
    if (p.cara) {
      const cima = pisos[pisos.length - 1];
      const R = cima.radioCara;
      const c = construirCara({ ...tallerMuneco(kit, R / 0.27), R }, { ojos: p.ojos, nariz: 'ninguna', boca: p.boca }, { a: R, b: R, c: R, zc: cima.zc, cuerpo: cima.cuerpo });
      solido = kit.M.union([solido, ...(c.figura ?? []), ...(c.detalle ?? [])]);
      detalles.push({ nombre: 'dibujo', perfil: c.perfil });
      // Con cara, el segundo color es para los ojos y la boca.
      if (c.detalle?.length) kit.pintar(kit.M.union(c.detalle));
    } else if (cortes.length) kit.segundoColorDesde(solido, cortes[0]);
    return { solido, detalles, avisos };
  },
};
