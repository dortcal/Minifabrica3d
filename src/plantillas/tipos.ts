// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Contrato de plantilla: añadir un proyecto nuevo = crear una carpeta con un objeto que cumpla
 * esta interfaz y registrarlo en `registro.ts`. El editor y el motor no cambian.
 */
import type { Forma, Icono } from '../motor/formas';
import type { Kit } from '../motor/kit';
import type { Fuente, FuenteId } from '../motor/fuentes';
import type { Aviso, NombresPartes, Pieza } from '../motor/tipos';
import { decodificarFigura } from '../motor/figura';
import { decodificarImagen } from '../motor/imagen';

/** Una tarjeta. Las que comparten `tema` van seguidas y salen juntas bajo ese título. */
export interface Opcion<T extends string = string> { valor: T; etiqueta: string; tema?: string }

interface CampoBase<P> {
  clave: keyof P & string;
  etiqueta: string;
  grupo: GrupoId;
  /** Si se indica, el control solo aparece cuando devuelve true (p. ej. tamaño del dibujo libre). */
  visible?: (p: P) => boolean;
  /**
   * Si es true, al cambiar este valor el visor vuelve a la vista inicial: el cambio desplaza la
   * pieza (p. ej. la anilla pasa de un lado a otro) y con la cámara anterior quedaría cortada.
   */
  recolocarVista?: boolean;
}

export type Campo<P> =
  | (CampoBase<P> & { tipo: 'numero'; unidad?: 'mm'; paso: number })
  | (CampoBase<P> & { tipo: 'texto'; maxLongitud: number; multilinea?: boolean })
  /** `muestras`: cada opción lleva su foto en 3D, src/app/muestras/<muestras>-<valor>.webp (`npm run muestras`). */
  | (CampoBase<P> & { tipo: 'opcion'; opciones: readonly Opcion[]; muestras?: string })
  | (CampoBase<P> & { tipo: 'interruptor' })
  /**
   * Tablero para colocar a mano la capa móvil del plano (`Pieza.plano.movil`): `clave` es la x
   * y `claveY` la y del centro (mm). Al moverla se fija antes `activar` (p. ej. «Donde yo quiera»).
   */
  | (CampoBase<P> & { tipo: 'colocar'; claveY: keyof P & string; activar?: { clave: keyof P & string; valor: string } })
  /**
   * Imagen propia del alumno: `clave` guarda la rejilla en texto (motor/imagen.ts), `claveNivel`
   * el deslizador «Cuánto dibujo» y `claveInvertir` el interruptor «Al revés».
   */
  | (CampoBase<P> & { tipo: 'imagen'; claveNivel: keyof P & string; claveInvertir: keyof P & string })
  /**
   * Dibujo al que se da volumen: `clave` guarda la figura en texto (motor/figura.ts). Al elegir otro
   * dibujo cambian a la vez sus alturas, su segundo color y si se cierran los huecos.
   */
  | (CampoBase<P> & { tipo: 'figura'; claveAlturas: keyof P & string; claveSegundo: keyof P & string; claveRellenar: keyof P & string })
  /**
   * Una fila por cada color del dibujo guardado en `claveFigura`: `clave` son las alturas (un dígito
   * por color) y `claveSegundo`, los colores que van con el segundo filamento (0/1).
   */
  | (CampoBase<P> & { tipo: 'zonas'; claveFigura: keyof P & string; claveSegundo: keyof P & string; conAlturas: (p: P) => boolean });

export type GrupoId = 'forma' | 'texto' | 'decoracion' | 'estilo' | 'medidas' | 'acabado' | 'iman' | 'fijacion' | 'uso' | 'reves'
  | 'personaje' | 'cabeza' | 'cara' | 'pelo' | 'cuerpo' | 'adornos' | 'peana' | 'idea' | 'piso1' | 'piso2' | 'piso3' | 'efectos'
  | 'volumen' | 'zonas' | 'montaje';

export type Rango = { min: number; max: number };

/** Pieza que no se imprime y hay que tener para terminar el proyecto (p. ej. el imán de la nevera). */
export interface PiezaComprada { tipo: 'iman-disco'; diametro: number; grosor: number }

export interface ContextoBuild {
  kit: Kit;
  fuente: (id: FuenteId) => Fuente;
}

export interface Plantilla<P extends object> {
  id: string;
  /** Versión del esquema de parámetros (para migrar proyectos guardados). */
  version: number;
  nombre: string;
  /** Nombre breve para listas (p. ej. «Llavero»). */
  nombreCorto: string;
  descripcion: string;
  valoresIniciales: P;
  /** Traduce parámetros guardados con versiones anteriores (claves antiguas) a las actuales. */
  migrar?: (entrada: Record<string, unknown>) => Partial<P>;
  campos: Campo<P>[];
  /** Rangos válidos de cada parámetro numérico; pueden depender de otros parámetros. */
  rangos: (p: P) => Partial<Record<keyof P, Rango>>;
  /** Fuentes que necesita con estos parámetros (para precargarlas). */
  fuentesNecesarias: (p: P) => FuenteId[];
  build: (p: P, ctx: ContextoBuild) => Pieza;
  /** Piezas compradas que necesita con estos parámetros: el editor las enseña al alumno. */
  piezasCompradas?: (p: P) => PiezaComprada[];
  /** La pieza se imprime y se mira de pie (un trofeo): el visor la enseña de frente. */
  dePie?: boolean;
  /** Grados a partir de los que el visor marca una arista (40 si no se dice). */
  anguloArista?: number;
  /** Nombre del diseño mientras el alumno no escriba ningún texto (si no, el de la plantilla). */
  nombreSinTexto?: (p: P) => string;
  /** Qué hay que hacer con las piezas al sacarlas de la impresora (p. ej. encajarlas). */
  instrucciones?: (p: P) => string[];
  /**
   * Nombre de cada parte a dos colores, si no son «base» y «letras y dibujos». Con esto, el segundo
   * color es una parte entera de la pieza (ver Kit.segundoColorDesde).
   */
  partesColor?: NombresPartes;
  /**
   * Parte que conserva el color ya elegido al pasar a dos colores. Por defecto, con `partesColor`, es
   * el detalle (el trofeo, no su peana).
   */
  colorPrincipal?: 'base' | 'detalle';
  /** Aviso cuando se piden dos colores y no hay nada que pintar con el segundo. */
  sinSegundoColor?: string;
  /** Campos que cambia el botón «¡Sorpréndeme!». Sin ellos, el botón no aparece. */
  alAzar?: (keyof P & string)[];
  /** Avisos propios de la plantilla (además de las reglas generales). */
  reglas?: (p: P) => Aviso[];
  /**
   * Ajustes automáticos cuando el alumno cambia un valor (p. ej. mantener la proporción de un
   * corazón). Recibe los parámetros ya cambiados y los anteriores; devuelve solo lo que corrige.
   * `efectivos` son los valores reales de la última construcción (ver `Pieza.efectivos`), si se conocen.
   */
  alCambiar?: (clave: keyof P & string, p: P, anterior: P, efectivos?: Record<string, number>) => Partial<P>;
}

/** Aplica un cambio del alumno: ajustes de la plantilla + normalización (rangos, opciones). */
export function aplicarCambio<P extends object>(
  pl: Plantilla<P>, actual: P, clave: keyof P & string, valor: unknown, efectivos?: Record<string, number>,
): P {
  const cambiado = { ...actual, [clave]: valor } as P;
  return normalizarParametros(pl, { ...cambiado, ...pl.alCambiar?.(clave, cambiado, actual, efectivos) });
}

/**
 * Un diseño al azar: cambia los campos de `alAzar` y deja como están los demás (los textos, el tamaño…).
 * «Mi imagen» no sale nunca: sin una imagen subida no dibuja nada.
 */
export function sorprender<P extends object>(pl: Plantilla<P>, actual: P, azar: () => number = Math.random): P {
  let p = actual;
  for (const clave of pl.alAzar ?? []) {
    const campo = pl.campos.find((c) => c.clave === clave);
    if (!campo) continue;
    let valor: unknown;
    if (campo.tipo === 'opcion') {
      const opciones = campo.opciones.filter((o) => o.valor !== 'imagen');
      valor = opciones[Math.floor(azar() * opciones.length)].valor;
    } else if (campo.tipo === 'interruptor') {
      valor = azar() < 0.5;
    } else if (campo.tipo === 'numero') {
      const r = (pl.rangos(p) as Record<string, Rango | undefined>)[clave];
      if (!r) continue;
      // Tamaños medianos: los extremos rara vez quedan bien.
      const n = r.min + (r.max - r.min) * (0.15 + 0.5 * azar());
      valor = Math.round(n / campo.paso) * campo.paso;
    } else continue;
    p = { ...p, [clave]: valor };
  }
  return normalizarParametros(pl, p);
}

/** Ajusta cada número a su rango y repara valores no válidos (NaN, tipos incorrectos). */
export function normalizarParametros<P extends object>(pl: Plantilla<P>, entrada: Partial<P>): P {
  const p = { ...pl.valoresIniciales } as Record<string, unknown>;
  const ini = pl.valoresIniciales as Record<string, unknown>;
  const datos = { ...entrada, ...pl.migrar?.(entrada as Record<string, unknown>) };
  for (const [k, v] of Object.entries(datos)) {
    // Solo claves propias de la plantilla: «__proto__», «constructor»… de un archivo se ignoran.
    if (!Object.prototype.hasOwnProperty.call(ini, k)) continue;
    if (typeof ini[k] === 'number') {
      const n = Number(v);
      if (Number.isFinite(n)) p[k] = n;
    } else if (typeof ini[k] === typeof v) {
      p[k] = v;
    }
  }
  for (const campo of pl.campos) {
    if (campo.tipo === 'opcion' && !campo.opciones.some((o) => o.valor === p[campo.clave])) p[campo.clave] = ini[campo.clave];
    if (campo.tipo === 'texto') p[campo.clave] = String(p[campo.clave]).slice(0, campo.maxLongitud);
    // Una imagen que no se puede leer (archivo manipulado o estropeado) se descarta entera.
    if (campo.tipo === 'imagen' && p[campo.clave] !== '' && !decodificarImagen(String(p[campo.clave]))) p[campo.clave] = '';
    if (campo.tipo === 'figura' && p[campo.clave] !== '' && !decodificarFigura(String(p[campo.clave]))) p[campo.clave] = '';
  }
  // Los rangos pueden depender de otros valores: se aplican dos veces para estabilizar.
  for (let i = 0; i < 2; i++) {
    const r = pl.rangos(p as P) as Record<string, Rango | undefined>;
    for (const [k, rango] of Object.entries(r)) {
      if (!rango) continue;
      p[k] = Math.min(rango.max, Math.max(rango.min, p[k] as number));
    }
  }
  return p as P;
}

export const OPCIONES_FUENTE = [
  { valor: 'redonda', etiqueta: 'Redonda' },
  { valor: 'divertida', etiqueta: 'Divertida' },
  { valor: 'clara', etiqueta: 'Clara' },
  { valor: 'deportiva', etiqueta: 'Deportiva' },
  { valor: 'cursiva', etiqueta: 'Cursiva' },
  { valor: 'videojuego', etiqueta: 'Videojuego' },
] as const;

/** Dibujos, por temas (`tema` pone un título en las tarjetas). */
export const OPCIONES_ICONO: readonly Opcion<Icono>[] = [
  { valor: 'ninguno', etiqueta: 'Sin dibujo' },
  { valor: 'imagen', etiqueta: 'Mi imagen' },
  { valor: 'corazon', etiqueta: 'Corazón', tema: 'Favoritos' },
  { valor: 'estrella', etiqueta: 'Estrella', tema: 'Favoritos' },
  { valor: 'rayo', etiqueta: 'Rayo', tema: 'Favoritos' },
  { valor: 'corona', etiqueta: 'Corona', tema: 'Favoritos' },
  { valor: 'diamante', etiqueta: 'Diamante', tema: 'Favoritos' },
  { valor: 'fuego', etiqueta: 'Fuego', tema: 'Favoritos' },
  { valor: 'sol', etiqueta: 'Sol', tema: 'Cielo y naturaleza' },
  { valor: 'luna', etiqueta: 'Luna', tema: 'Cielo y naturaleza' },
  { valor: 'nube', etiqueta: 'Nube', tema: 'Cielo y naturaleza' },
  { valor: 'arcoiris', etiqueta: 'Arcoíris', tema: 'Cielo y naturaleza' },
  { valor: 'planeta', etiqueta: 'Planeta', tema: 'Cielo y naturaleza' },
  { valor: 'copo', etiqueta: 'Copo de nieve', tema: 'Cielo y naturaleza' },
  { valor: 'flor', etiqueta: 'Flor', tema: 'Cielo y naturaleza' },
  { valor: 'gato', etiqueta: 'Gato', tema: 'Animales' },
  { valor: 'perro', etiqueta: 'Perro', tema: 'Animales' },
  { valor: 'conejo', etiqueta: 'Conejo', tema: 'Animales' },
  { valor: 'huella', etiqueta: 'Huella', tema: 'Animales' },
  { valor: 'pez', etiqueta: 'Pez', tema: 'Animales' },
  { valor: 'mariposa', etiqueta: 'Mariposa', tema: 'Animales' },
  { valor: 'tortuga', etiqueta: 'Tortuga', tema: 'Animales' },
  { valor: 'dinosaurio', etiqueta: 'Dinosaurio', tema: 'Animales' },
  { valor: 'pulpo', etiqueta: 'Pulpo', tema: 'Animales' },
  { valor: 'buho', etiqueta: 'Búho', tema: 'Animales' },
  { valor: 'balon', etiqueta: 'Balón', tema: 'Deporte y juegos' },
  { valor: 'baloncesto', etiqueta: 'Baloncesto', tema: 'Deporte y juegos' },
  { valor: 'copa', etiqueta: 'Copa', tema: 'Deporte y juegos' },
  { valor: 'medalla', etiqueta: 'Medalla', tema: 'Deporte y juegos' },
  { valor: 'mando', etiqueta: 'Mando', tema: 'Deporte y juegos' },
  { valor: 'dado', etiqueta: 'Dado', tema: 'Deporte y juegos' },
  { valor: 'robot', etiqueta: 'Robot', tema: 'Ciencia, cole y música' },
  { valor: 'cohete', etiqueta: 'Cohete', tema: 'Ciencia, cole y música' },
  { valor: 'engranaje', etiqueta: 'Engranaje', tema: 'Ciencia, cole y música' },
  { valor: 'bombilla', etiqueta: 'Bombilla', tema: 'Ciencia, cole y música' },
  { valor: 'lapiz', etiqueta: 'Lápiz', tema: 'Ciencia, cole y música' },
  { valor: 'libro', etiqueta: 'Libro', tema: 'Ciencia, cole y música' },
  { valor: 'nota', etiqueta: 'Música', tema: 'Ciencia, cole y música' },
  { valor: 'helado', etiqueta: 'Helado', tema: 'Comida y fiestas' },
  { valor: 'pizza', etiqueta: 'Pizza', tema: 'Comida y fiestas' },
  { valor: 'magdalena', etiqueta: 'Magdalena', tema: 'Comida y fiestas' },
  { valor: 'regalo', etiqueta: 'Regalo', tema: 'Comida y fiestas' },
  { valor: 'arbol', etiqueta: 'Árbol de Navidad', tema: 'Comida y fiestas' },
  { valor: 'calabaza', etiqueta: 'Calabaza', tema: 'Comida y fiestas' },
  { valor: 'fantasma', etiqueta: 'Fantasma', tema: 'Comida y fiestas' },
];

export const OPCIONES_FORMA: readonly Opcion<Forma>[] = [
  { valor: 'rectangulo', etiqueta: 'Rectángulo', tema: 'Sencillas' },
  { valor: 'capsula', etiqueta: 'Cápsula', tema: 'Sencillas' },
  { valor: 'circulo', etiqueta: 'Círculo', tema: 'Sencillas' },
  { valor: 'ovalo', etiqueta: 'Óvalo', tema: 'Sencillas' },
  { valor: 'triangulo', etiqueta: 'Triángulo', tema: 'Sencillas' },
  { valor: 'hexagono', etiqueta: 'Hexágono', tema: 'Sencillas' },
  { valor: 'octogono', etiqueta: 'Octógono', tema: 'Sencillas' },
  { valor: 'corazon', etiqueta: 'Corazón', tema: 'Con carácter' },
  { valor: 'estrella', etiqueta: 'Estrella', tema: 'Con carácter' },
  { valor: 'escudo', etiqueta: 'Escudo', tema: 'Con carácter' },
  { valor: 'nube', etiqueta: 'Nube', tema: 'Con carácter' },
  { valor: 'flor', etiqueta: 'Flor', tema: 'Con carácter' },
  { valor: 'bocadillo', etiqueta: 'Bocadillo', tema: 'Con carácter' },
  { valor: 'etiqueta', etiqueta: 'Etiqueta', tema: 'Con carácter' },
  { valor: 'entrada', etiqueta: 'Entrada', tema: 'Con carácter' },
  { valor: 'casa', etiqueta: 'Casa', tema: 'Objetos' },
  { valor: 'camiseta', etiqueta: 'Camiseta', tema: 'Objetos' },
  { valor: 'mando', etiqueta: 'Mando', tema: 'Objetos' },
  { valor: 'manzana', etiqueta: 'Manzana', tema: 'Objetos' },
  { valor: 'fantasma', etiqueta: 'Fantasma', tema: 'Objetos' },
  { valor: 'gato', etiqueta: 'Gato', tema: 'Animales' },
  { valor: 'oso', etiqueta: 'Oso', tema: 'Animales' },
  { valor: 'pez', etiqueta: 'Pez', tema: 'Animales' },
  { valor: 'hueso', etiqueta: 'Hueso', tema: 'Animales' },
];

export const OPCIONES_ACABADO = [
  { valor: 'relieve', etiqueta: 'Letras que sobresalen' },
  { valor: 'grabado', etiqueta: 'Letras hundidas' },
] as const;
