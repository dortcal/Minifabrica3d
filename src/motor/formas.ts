// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Catálogo de formas e iconos (datos puros, sin WASM): lo usan el motor y también la interfaz.
 */
const FORMAS_BASICAS = ['rectangulo', 'capsula', 'circulo', 'corazon', 'estrella', 'hexagono', 'escudo', 'nube', 'camiseta', 'triangulo', 'ovalo', 'casa'] as const;
/** Siluetas dibujadas en motor/siluetas.ts. */
const FORMAS_DIBUJADAS = ['octogono', 'flor', 'bocadillo', 'etiqueta', 'entrada', 'mando', 'manzana', 'fantasma', 'gato', 'oso', 'pez', 'hueso'] as const;
export type FormaDibujada = (typeof FORMAS_DIBUJADAS)[number];
export const FORMAS = [...FORMAS_BASICAS, ...FORMAS_DIBUJADAS] as const;
export type Forma = (typeof FORMAS)[number];

/** «imagen» es la imagen propia del alumno (ver motor/imagen.ts); su miniatura es un cuadro con un paisaje. */
const ICONOS_BASICOS = ['ninguno', 'corazon', 'estrella', 'rayo', 'luna', 'flor', 'balon', 'copa', 'corona', 'robot', 'imagen'] as const;
/** Dibujos de motor/dibujos.ts. */
const ICONOS_DIBUJADOS = [
  'diamante', 'fuego', 'sol', 'nube', 'arcoiris', 'planeta', 'copo',
  'gato', 'perro', 'conejo', 'huella', 'pez', 'mariposa', 'tortuga', 'dinosaurio', 'pulpo', 'buho',
  'baloncesto', 'medalla', 'mando', 'dado', 'cohete', 'engranaje', 'bombilla', 'lapiz', 'libro', 'nota',
  'helado', 'pizza', 'magdalena', 'regalo', 'calabaza', 'fantasma', 'arbol',
] as const;
/** Los 100 dibujos por temas de motor/catalogo/. */
const ICONOS_CATALOGO = [
  'gota', 'trebol', 'hoja', 'seta', 'cactus', 'tulipan', 'montana', 'volcan', 'palmera',
  'fugaz', 'ovni', 'astronauta',
  'oso', 'panda', 'zorro', 'leon', 'elefante', 'mono', 'rana', 'cerdo', 'vaca', 'oveja', 'koala', 'pollito', 'pato', 'caracol', 'serpiente', 'abeja', 'mariquita', 'murcielago',
  'ballena', 'tiburon', 'cangrejo', 'estrellamar', 'caballito', 'medusa', 'concha', 'ancla', 'velero', 'faro', 'sombrilla',
  'raqueta', 'bolo', 'diana', 'silbato', 'zapatilla', 'monopatin', 'bici', 'pesa',
  'puzle', 'torre', 'peonza', 'cometa', 'bloque', 'marcianito',
  'mochila', 'tijeras', 'paleta', 'matraz', 'imanU', 'lupa', 'microscopio', 'atomo', 'reloj', 'birrete', 'ordenador', 'calculadora',
  'guitarra', 'tambor', 'microfono', 'auriculares', 'piano',
  'manzana', 'platano', 'cerezas', 'fresa', 'sandia', 'pina', 'zanahoria', 'hamburguesa', 'donut', 'piruleta', 'palomitas', 'huevo',
  'coche', 'autobus', 'tren', 'avion', 'helicoptero', 'tractor', 'aerostatico',
  'globos', 'tarta', 'campana', 'baston', 'nieve', 'sombrero', 'castillo', 'varita', 'unicornio',
] as const;
export type IconoCatalogo = (typeof ICONOS_CATALOGO)[number];
export type IconoDibujado = (typeof ICONOS_DIBUJADOS)[number] | IconoCatalogo;
export const ICONOS = [...ICONOS_BASICOS, ...ICONOS_DIBUJADOS, ...ICONOS_CATALOGO] as const;
export type Icono = (typeof ICONOS)[number];

/** Contornos de las piezas redondas (medallas y fichas). Ver motor/medallas.ts. */
export const CONTORNOS = ['circulo', 'estriado', 'roseta', 'sol', 'engranaje', 'hexagono', 'escudo', 'octogono', 'estrella'] as const;
export type Contorno = (typeof CONTORNOS)[number];

/** Borde decorado de las piezas redondas. */
export const ORILLAS = ['liso', 'puntos', 'bloques', 'ninguno'] as const;
export type Orilla = (typeof ORILLAS)[number];

/** Adornos de las piezas redondas. */
export const ADORNOS = ['laurel', 'estrellas', 'ninguno'] as const;
export type Adorno = (typeof ADORNOS)[number];

/** Lo que corona un trofeo. Ver motor/trofeos.ts. */
export const REMATES = ['copa', 'estrella', 'balon', 'medallon'] as const;
export type Remate = (typeof REMATES)[number];

/** Peanas de los trofeos. */
export const PEANAS = ['cuadrada', 'escalones', 'redonda'] as const;
export type Peana = (typeof PEANAS)[number];

/**
 * Relación ancho / alto con la que cada forma se ve bien (medida sobre su perfil sin estirar;
 * una prueba comprueba que coincide). `null` = la forma admite cualquier proporción.
 */
export const PROPORCION_NATURAL: Record<Forma, number | null> = {
  rectangulo: null,
  capsula: null,
  circulo: 1,
  corazon: 1.106,
  estrella: 1.049,
  hexagono: 0.874,
  escudo: 0.912,
  nube: 1.569,
  camiseta: 1.01,
  triangulo: 1.14,
  ovalo: null,
  casa: 1.04,
  octogono: 1,
  flor: 1,
  bocadillo: 1.247,
  etiqueta: 1.667,
  entrada: 1.786,
  mando: 1.573,
  manzana: 0.926,
  fantasma: 0.803,
  gato: 1.056,
  oso: 1.109,
  pez: 1.542,
  hueso: 1.903,
};
