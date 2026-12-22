// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Catálogo de formas e iconos (datos puros, sin WASM): lo usan el motor y también la interfaz.
 */
export const FORMAS = ['rectangulo', 'capsula', 'circulo', 'corazon', 'estrella', 'hexagono', 'escudo', 'nube', 'camiseta', 'triangulo', 'ovalo', 'casa'] as const;
export type Forma = (typeof FORMAS)[number];

/** «imagen» es la imagen propia del alumno (ver motor/imagen.ts); su miniatura es un cuadro con un paisaje. */
export const ICONOS = ['ninguno', 'corazon', 'estrella', 'rayo', 'luna', 'flor', 'balon', 'copa', 'corona', 'robot', 'imagen'] as const;
export type Icono = (typeof ICONOS)[number];

/** Contornos de las piezas redondas (medallas y fichas). Ver motor/medallas.ts. */
export const CONTORNOS = ['circulo', 'estriado', 'roseta', 'sol', 'engranaje', 'hexagono', 'escudo'] as const;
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
};
