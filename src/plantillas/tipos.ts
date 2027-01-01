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
  { valor: 'sol', etiqueta: 'Sol', tema: 'Naturaleza' },
  { valor: 'luna', etiqueta: 'Luna', tema: 'Naturaleza' },
  { valor: 'nube', etiqueta: 'Nube', tema: 'Naturaleza' },
  { valor: 'arcoiris', etiqueta: 'Arcoíris', tema: 'Naturaleza' },
  { valor: 'copo', etiqueta: 'Copo de nieve', tema: 'Naturaleza' },
  { valor: 'flor', etiqueta: 'Flor', tema: 'Naturaleza' },
  { valor: 'gota', etiqueta: 'Gota', tema: 'Naturaleza' },
  { valor: 'trebol', etiqueta: 'Trébol', tema: 'Naturaleza' },
  { valor: 'hoja', etiqueta: 'Hoja', tema: 'Naturaleza' },
  { valor: 'seta', etiqueta: 'Seta', tema: 'Naturaleza' },
  { valor: 'cactus', etiqueta: 'Cactus', tema: 'Naturaleza' },
  { valor: 'tulipan', etiqueta: 'Tulipán', tema: 'Naturaleza' },
  { valor: 'montana', etiqueta: 'Montaña', tema: 'Naturaleza' },
  { valor: 'volcan', etiqueta: 'Volcán', tema: 'Naturaleza' },
  { valor: 'palmera', etiqueta: 'Palmera', tema: 'Naturaleza' },
  { valor: 'planeta', etiqueta: 'Planeta', tema: 'Espacio' },
  { valor: 'cohete', etiqueta: 'Cohete', tema: 'Espacio' },
  { valor: 'fugaz', etiqueta: 'Estrella fugaz', tema: 'Espacio' },
  { valor: 'ovni', etiqueta: 'Ovni', tema: 'Espacio' },
  { valor: 'astronauta', etiqueta: 'Astronauta', tema: 'Espacio' },
  { valor: 'gato', etiqueta: 'Gato', tema: 'Animales' },
  { valor: 'perro', etiqueta: 'Perro', tema: 'Animales' },
  { valor: 'conejo', etiqueta: 'Conejo', tema: 'Animales' },
  { valor: 'huella', etiqueta: 'Huella', tema: 'Animales' },
  { valor: 'mariposa', etiqueta: 'Mariposa', tema: 'Animales' },
  { valor: 'tortuga', etiqueta: 'Tortuga', tema: 'Animales' },
  { valor: 'dinosaurio', etiqueta: 'Dinosaurio', tema: 'Animales' },
  { valor: 'buho', etiqueta: 'Búho', tema: 'Animales' },
  { valor: 'oso', etiqueta: 'Oso', tema: 'Animales' },
  { valor: 'panda', etiqueta: 'Panda', tema: 'Animales' },
  { valor: 'zorro', etiqueta: 'Zorro', tema: 'Animales' },
  { valor: 'leon', etiqueta: 'León', tema: 'Animales' },
  { valor: 'elefante', etiqueta: 'Elefante', tema: 'Animales' },
  { valor: 'mono', etiqueta: 'Mono', tema: 'Animales' },
  { valor: 'rana', etiqueta: 'Rana', tema: 'Animales' },
  { valor: 'cerdo', etiqueta: 'Cerdo', tema: 'Animales' },
  { valor: 'vaca', etiqueta: 'Vaca', tema: 'Animales' },
  { valor: 'oveja', etiqueta: 'Oveja', tema: 'Animales' },
  { valor: 'koala', etiqueta: 'Koala', tema: 'Animales' },
  { valor: 'pollito', etiqueta: 'Pollito', tema: 'Animales' },
  { valor: 'pato', etiqueta: 'Pato', tema: 'Animales' },
  { valor: 'caracol', etiqueta: 'Caracol', tema: 'Animales' },
  { valor: 'serpiente', etiqueta: 'Serpiente', tema: 'Animales' },
  { valor: 'abeja', etiqueta: 'Abeja', tema: 'Animales' },
  { valor: 'mariquita', etiqueta: 'Mariquita', tema: 'Animales' },
  { valor: 'murcielago', etiqueta: 'Murciélago', tema: 'Animales' },
  { valor: 'pez', etiqueta: 'Pez', tema: 'Mar y playa' },
  { valor: 'pulpo', etiqueta: 'Pulpo', tema: 'Mar y playa' },
  { valor: 'ballena', etiqueta: 'Ballena', tema: 'Mar y playa' },
  { valor: 'tiburon', etiqueta: 'Tiburón', tema: 'Mar y playa' },
  { valor: 'cangrejo', etiqueta: 'Cangrejo', tema: 'Mar y playa' },
  { valor: 'estrellamar', etiqueta: 'Estrella de mar', tema: 'Mar y playa' },
  { valor: 'caballito', etiqueta: 'Caballito de mar', tema: 'Mar y playa' },
  { valor: 'medusa', etiqueta: 'Medusa', tema: 'Mar y playa' },
  { valor: 'concha', etiqueta: 'Concha', tema: 'Mar y playa' },
  { valor: 'ancla', etiqueta: 'Ancla', tema: 'Mar y playa' },
  { valor: 'velero', etiqueta: 'Velero', tema: 'Mar y playa' },
  { valor: 'faro', etiqueta: 'Faro', tema: 'Mar y playa' },
  { valor: 'sombrilla', etiqueta: 'Sombrilla', tema: 'Mar y playa' },
  { valor: 'balon', etiqueta: 'Balón', tema: 'Deporte' },
  { valor: 'baloncesto', etiqueta: 'Baloncesto', tema: 'Deporte' },
  { valor: 'copa', etiqueta: 'Copa', tema: 'Deporte' },
  { valor: 'medalla', etiqueta: 'Medalla', tema: 'Deporte' },
  { valor: 'raqueta', etiqueta: 'Tenis', tema: 'Deporte' },
  { valor: 'bolo', etiqueta: 'Bolos', tema: 'Deporte' },
  { valor: 'diana', etiqueta: 'Diana', tema: 'Deporte' },
  { valor: 'silbato', etiqueta: 'Silbato', tema: 'Deporte' },
  { valor: 'zapatilla', etiqueta: 'Zapatilla', tema: 'Deporte' },
  { valor: 'monopatin', etiqueta: 'Monopatín', tema: 'Deporte' },
  { valor: 'bici', etiqueta: 'Bicicleta', tema: 'Deporte' },
  { valor: 'pesa', etiqueta: 'Pesa', tema: 'Deporte' },
  { valor: 'mando', etiqueta: 'Mando', tema: 'Juegos' },
  { valor: 'dado', etiqueta: 'Dado', tema: 'Juegos' },
  { valor: 'puzle', etiqueta: 'Puzle', tema: 'Juegos' },
  { valor: 'torre', etiqueta: 'Torre de ajedrez', tema: 'Juegos' },
  { valor: 'peonza', etiqueta: 'Peonza', tema: 'Juegos' },
  { valor: 'cometa', etiqueta: 'Cometa', tema: 'Juegos' },
  { valor: 'bloque', etiqueta: 'Bloque', tema: 'Juegos' },
  { valor: 'marcianito', etiqueta: 'Marcianito', tema: 'Juegos' },
  { valor: 'robot', etiqueta: 'Robot', tema: 'Cole y ciencia' },
  { valor: 'engranaje', etiqueta: 'Engranaje', tema: 'Cole y ciencia' },
  { valor: 'bombilla', etiqueta: 'Bombilla', tema: 'Cole y ciencia' },
  { valor: 'lapiz', etiqueta: 'Lápiz', tema: 'Cole y ciencia' },
  { valor: 'libro', etiqueta: 'Libro', tema: 'Cole y ciencia' },
  { valor: 'mochila', etiqueta: 'Mochila', tema: 'Cole y ciencia' },
  { valor: 'tijeras', etiqueta: 'Tijeras', tema: 'Cole y ciencia' },
  { valor: 'paleta', etiqueta: 'Paleta de pintor', tema: 'Cole y ciencia' },
  { valor: 'matraz', etiqueta: 'Matraz', tema: 'Cole y ciencia' },
  { valor: 'imanU', etiqueta: 'Imán', tema: 'Cole y ciencia' },
  { valor: 'lupa', etiqueta: 'Lupa', tema: 'Cole y ciencia' },
  { valor: 'microscopio', etiqueta: 'Microscopio', tema: 'Cole y ciencia' },
  { valor: 'atomo', etiqueta: 'Átomo', tema: 'Cole y ciencia' },
  { valor: 'reloj', etiqueta: 'Reloj', tema: 'Cole y ciencia' },
  { valor: 'birrete', etiqueta: 'Birrete', tema: 'Cole y ciencia' },
  { valor: 'ordenador', etiqueta: 'Ordenador', tema: 'Cole y ciencia' },
  { valor: 'calculadora', etiqueta: 'Calculadora', tema: 'Cole y ciencia' },
  { valor: 'nota', etiqueta: 'Música', tema: 'Música' },
  { valor: 'guitarra', etiqueta: 'Guitarra', tema: 'Música' },
  { valor: 'tambor', etiqueta: 'Tambor', tema: 'Música' },
  { valor: 'microfono', etiqueta: 'Micrófono', tema: 'Música' },
  { valor: 'auriculares', etiqueta: 'Auriculares', tema: 'Música' },
  { valor: 'piano', etiqueta: 'Piano', tema: 'Música' },
  { valor: 'helado', etiqueta: 'Helado', tema: 'Comida' },
  { valor: 'pizza', etiqueta: 'Pizza', tema: 'Comida' },
  { valor: 'magdalena', etiqueta: 'Magdalena', tema: 'Comida' },
  { valor: 'manzana', etiqueta: 'Manzana', tema: 'Comida' },
  { valor: 'platano', etiqueta: 'Plátano', tema: 'Comida' },
  { valor: 'cerezas', etiqueta: 'Cerezas', tema: 'Comida' },
  { valor: 'fresa', etiqueta: 'Fresa', tema: 'Comida' },
  { valor: 'sandia', etiqueta: 'Sandía', tema: 'Comida' },
  { valor: 'pina', etiqueta: 'Piña', tema: 'Comida' },
  { valor: 'zanahoria', etiqueta: 'Zanahoria', tema: 'Comida' },
  { valor: 'hamburguesa', etiqueta: 'Hamburguesa', tema: 'Comida' },
  { valor: 'donut', etiqueta: 'Dónut', tema: 'Comida' },
  { valor: 'piruleta', etiqueta: 'Piruleta', tema: 'Comida' },
  { valor: 'palomitas', etiqueta: 'Palomitas', tema: 'Comida' },
  { valor: 'huevo', etiqueta: 'Huevo frito', tema: 'Comida' },
  { valor: 'coche', etiqueta: 'Coche', tema: 'Transportes' },
  { valor: 'autobus', etiqueta: 'Autobús', tema: 'Transportes' },
  { valor: 'tren', etiqueta: 'Tren', tema: 'Transportes' },
  { valor: 'avion', etiqueta: 'Avión', tema: 'Transportes' },
  { valor: 'helicoptero', etiqueta: 'Helicóptero', tema: 'Transportes' },
  { valor: 'tractor', etiqueta: 'Tractor', tema: 'Transportes' },
  { valor: 'aerostatico', etiqueta: 'Globo aerostático', tema: 'Transportes' },
  { valor: 'regalo', etiqueta: 'Regalo', tema: 'Fiestas y fantasía' },
  { valor: 'arbol', etiqueta: 'Árbol de Navidad', tema: 'Fiestas y fantasía' },
  { valor: 'calabaza', etiqueta: 'Calabaza', tema: 'Fiestas y fantasía' },
  { valor: 'fantasma', etiqueta: 'Fantasma', tema: 'Fiestas y fantasía' },
  { valor: 'globos', etiqueta: 'Globos', tema: 'Fiestas y fantasía' },
  { valor: 'tarta', etiqueta: 'Tarta', tema: 'Fiestas y fantasía' },
  { valor: 'campana', etiqueta: 'Campana', tema: 'Fiestas y fantasía' },
  { valor: 'baston', etiqueta: 'Bastón de caramelo', tema: 'Fiestas y fantasía' },
  { valor: 'nieve', etiqueta: 'Muñeco de nieve', tema: 'Fiestas y fantasía' },
  { valor: 'sombrero', etiqueta: 'Sombrero de bruja', tema: 'Fiestas y fantasía' },
  { valor: 'castillo', etiqueta: 'Castillo', tema: 'Fiestas y fantasía' },
  { valor: 'varita', etiqueta: 'Varita mágica', tema: 'Fiestas y fantasía' },
  { valor: 'unicornio', etiqueta: 'Unicornio', tema: 'Fiestas y fantasía' },
];

/** Formas de llavero, imán y placa, por temas. */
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
  { valor: 'corona', etiqueta: 'Corona', tema: 'Con carácter' },
  { valor: 'diamante', etiqueta: 'Diamante', tema: 'Con carácter' },
  { valor: 'explosion', etiqueta: '¡Bum!', tema: 'Con carácter' },
  { valor: 'cinta', etiqueta: 'Cinta', tema: 'Con carácter' },
  { valor: 'bocadillo', etiqueta: 'Bocadillo', tema: 'Con carácter' },
  { valor: 'etiqueta', etiqueta: 'Etiqueta', tema: 'Con carácter' },
  { valor: 'entrada', etiqueta: 'Entrada', tema: 'Con carácter' },
  { valor: 'fantasma', etiqueta: 'Fantasma', tema: 'Con carácter' },
  { valor: 'flor', etiqueta: 'Flor', tema: 'Naturaleza' },
  { valor: 'trebol', etiqueta: 'Trébol', tema: 'Naturaleza' },
  { valor: 'sol', etiqueta: 'Sol', tema: 'Naturaleza' },
  { valor: 'nube', etiqueta: 'Nube', tema: 'Naturaleza' },
  { valor: 'seta', etiqueta: 'Seta', tema: 'Naturaleza' },
  { valor: 'manzana', etiqueta: 'Manzana', tema: 'Naturaleza' },
  { valor: 'casa', etiqueta: 'Casa', tema: 'Objetos' },
  { valor: 'camiseta', etiqueta: 'Camiseta', tema: 'Objetos' },
  { valor: 'mando', etiqueta: 'Mando', tema: 'Objetos' },
  { valor: 'libro', etiqueta: 'Libro', tema: 'Objetos' },
  { valor: 'mochila', etiqueta: 'Mochila', tema: 'Objetos' },
  { valor: 'magdalena', etiqueta: 'Magdalena', tema: 'Objetos' },
  { valor: 'coche', etiqueta: 'Coche', tema: 'Objetos' },
  { valor: 'autobus', etiqueta: 'Autobús', tema: 'Objetos' },
  { valor: 'cohete', etiqueta: 'Cohete', tema: 'Objetos' },
  { valor: 'gato', etiqueta: 'Gato', tema: 'Animales' },
  { valor: 'perro', etiqueta: 'Perro', tema: 'Animales' },
  { valor: 'conejo', etiqueta: 'Conejo', tema: 'Animales' },
  { valor: 'oso', etiqueta: 'Oso', tema: 'Animales' },
  { valor: 'rana', etiqueta: 'Rana', tema: 'Animales' },
  { valor: 'pez', etiqueta: 'Pez', tema: 'Animales' },
  { valor: 'ballena', etiqueta: 'Ballena', tema: 'Animales' },
  { valor: 'tortuga', etiqueta: 'Tortuga', tema: 'Animales' },
  { valor: 'mariposa', etiqueta: 'Mariposa', tema: 'Animales' },
  { valor: 'dinosaurio', etiqueta: 'Dinosaurio', tema: 'Animales' },
  { valor: 'hueso', etiqueta: 'Hueso', tema: 'Animales' },
];

export const OPCIONES_ACABADO = [
  { valor: 'relieve', etiqueta: 'Letras que sobresalen' },
  { valor: 'grabado', etiqueta: 'Letras hundidas' },
] as const;
