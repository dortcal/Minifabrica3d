// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Textos de la interfaz del editor: nombres de los pasos, consejos y formato de números. */
import type { GrupoId } from '../../plantillas/tipos';

export const NOMBRE_PASO: Record<GrupoId, string> = {
  forma: 'Forma',
  texto: 'Texto',
  decoracion: 'Dibujo',
  estilo: 'Estilo',
  medidas: 'Tamaño',
  acabado: 'Letras',
  iman: 'Imán',
  fijacion: 'Colgar',
  uso: 'Para qué',
  reves: 'Por detrás',
  personaje: 'Personaje',
  cabeza: 'Cabeza',
  cara: 'Cara',
  pelo: 'Pelo y gorro',
  cuerpo: 'Cuerpo',
  adornos: 'Adornos',
  peana: 'Peana',
  idea: 'Idea',
  piso1: 'Abajo',
  piso2: 'En medio',
  piso3: 'Arriba',
  efectos: 'Efectos',
  volumen: 'Volumen',
  zonas: 'Colores',
  montaje: 'De pie',
};

export const CONSEJO: Record<GrupoId, string> = {
  forma: 'Casi todas las formas guardan su dibujo: si cambias el largo, el alto cambia solo.',
  texto: 'Las palabras cortas se leen mejor. Si no caben, las letras se hacen más pequeñas solas.',
  decoracion: 'Un dibujo sencillo sale mejor en la impresora. Déjalo en un hueco libre, sin tapar las letras.',
  estilo: 'Las franjas y el borde sobresalen igual que las letras. Si las quitas, la camiseta queda más sencilla.',
  medidas: 'Más grueso es más fuerte, pero tarda más en imprimirse.',
  acabado: 'Las letras que sobresalen se notan con el dedo. Las hundidas parecen grabadas.',
  iman: 'Mejor un imán de neodimio (plateado y brillante): pequeño pero muy fuerte. Mídelo con una regla antes de elegirlo.',
  fijacion: 'Para colgarla en un clavo, elige el agujero de arriba. Para atornillarla, los dos agujeros.',
  uso: 'Para la nevera hace falta un imán pequeño. Para colgar, la camiseta lleva una anilla en el cuello, como en una percha.',
  reves: 'Aquí puedes poner tu nombre, la clase o la fecha. Las letras van hundidas para que la pieza se apoye bien en la impresora.',
  personaje: 'Empieza por el que más se parezca a tu idea. Luego puedes cambiarle todas las piezas.',
  cabeza: 'Mezcla lo que quieras: un robot con orejas de gato también vale.',
  cara: 'Los ojos y la boca sobresalen un poco para que se vean aunque uses un solo color.',
  pelo: 'Puedes poner pelo y gorro a la vez: el pelo asoma por debajo.',
  cuerpo: 'Los brazos levantados suben en diagonal: así la impresora no necesita soportes.',
  adornos: 'Una letra sola se lee mejor que dos. Si sujeta un cartel, escribe una palabra corta.',
  peana: 'Con peana se tiene de pie mucho mejor y puedes escribir su nombre.',
  idea: 'Elige una idea y cámbiala, o empieza con un cubo e inventa la tuya.',
  piso1: 'La figura de abajo sujeta a las demás: si es ancha, no se caerá.',
  piso2: 'Si es más ancha que la de abajo, se añade un embudo que la sujeta al imprimir.',
  piso3: 'Los conos y las pirámides quedan muy bien arriba del todo.',
  efectos: 'Retorcer funciona con las figuras que tienen esquinas: el cubo, el prisma y la estrella.',
  volumen: 'Cuanto más volumen, más bonito queda, pero tarda más en imprimirse.',
  zonas: 'Cada color puede tener su altura. Así se ven los detalles aunque imprimas con un solo filamento.',
  montaje: 'La peana sale aparte. La figura lleva abajo una pestaña que encaja en su ranura.',
};

const formato = (decimales: number) => new Intl.NumberFormat('es-ES', { minimumFractionDigits: decimales, maximumFractionDigits: decimales });

export const decimalesDePaso = (paso: number) => (paso >= 1 ? 0 : paso >= 0.1 ? 1 : 2);
export const mm = (valor: number, decimales = 1) => `${formato(decimales).format(valor)} mm`;

/** Consejos propios de un proyecto (si no hay, se usa el general de `CONSEJO`). */
const CONSEJO_PROYECTO: Record<string, Partial<Record<GrupoId, string>>> = {
  medalla: {
    forma: 'El engranaje queda genial para un premio de robótica, y el escudo, para un equipo.',
    texto: 'Arriba, el premio o el equipo. Abajo, el año o la clase. Las palabras cortas se leen mejor.',
    decoracion: 'Para un podio, haz tres medallas: 1º, 2º y 3º. Cambia solo el número del centro.',
    fijacion: 'Mide tu cinta con una regla antes de elegir. Las de medalla suelen medir unos 20 o 25 mm.',
  },
  trofeo: {
    forma: 'Elige lo que va arriba. Las copas y la corona están huecas: caben caramelos.',
    peana: 'En la «Lisa» y en el «Podio» caben las palabras más largas.',
    texto: 'Arriba, el premio. Abajo, la competición o el año. Las palabras cortas se leen mejor.',
    decoracion: 'Para un podio, haz tres trofeos: 1º, 2º y 3º. Cambia el número y baja un poco la altura de cada uno.',
    reves: 'Buen sitio para el nombre del cole y la fecha. Las letras van hundidas en la peana.',
  },
  dibujo: {
    decoracion: 'Un muñeco entero, visto de frente o de lado y con colores lisos, es lo que mejor queda.',
    volumen: '«Inflado» sale redondito, como un globo. «Por pisos» parece hecho con capas de cartón. «Liso» es el más rápido.',
    zonas: 'Truco: sube los ojos y la boca más que nada. Son lo primero que se mira.',
  },
  ficha: {
    forma: 'El canto de «Moneda» lleva rayitas alrededor, como las monedas de verdad.',
    texto: 'El texto en curva es opcional: en una ficha pequeña, mejor solo el número.',
    decoracion: 'Haz fichas de 1, 5 y 10 en colores distintos. En el programa de la impresora puedes poner muchas copias.',
  },
};

export const consejoPaso = (plantilla: string, grupo: GrupoId) => CONSEJO_PROYECTO[plantilla]?.[grupo] ?? CONSEJO[grupo];

/** Comparación con objetos conocidos para que el tamaño se entienda (medidas aproximadas). */
export function comparaTamano(mayorMm: number): string {
  if (mayorMm <= 24.5) return 'más o menos como una moneda de 1 euro';
  if (mayorMm <= 30) return 'más o menos como una moneda de 2 euros';
  if (mayorMm <= 60) return 'más o menos como una goma de borrar';
  if (mayorMm <= 95) return 'más o menos como una tarjeta';
  if (mayorMm <= 160) return 'más o menos como un móvil';
  return 'más grande que un móvil';
}

/**
 * Diámetro de las monedas de euro en mm (Reglamento (CE) n.º 975/98). Sirven para que el alumno se
 * haga una idea del tamaño del imán. Ojo: el euro mide 23,25 mm; la de 2 euros, 25,75 mm.
 */
const MONEDAS: { nombre: string; diametro: number }[] = [
  { nombre: '1 céntimo', diametro: 16.25 }, { nombre: '2 céntimos', diametro: 18.75 },
  { nombre: '10 céntimos', diametro: 19.75 }, { nombre: '5 céntimos', diametro: 21.25 },
  { nombre: '20 céntimos', diametro: 22.25 }, { nombre: '1 euro', diametro: 23.25 },
  { nombre: '50 céntimos', diametro: 24.25 }, { nombre: '2 euros', diametro: 25.75 },
];

/** «Un poco más pequeño que una moneda de 2 euros» si hay una moneda algo mayor (hasta 1,5 mm); si no, nada. */
export function comparaMoneda(diametroMm: number): string | null {
  const moneda = MONEDAS.find((m) => m.diametro >= diametroMm && m.diametro - diametroMm <= 1.5);
  if (!moneda) return null;
  return moneda.diametro - diametroMm < 0.3
    ? `Mide casi lo mismo que una moneda de ${moneda.nombre}.`
    : `Es un poco más pequeño que una moneda de ${moneda.nombre}.`;
}

/** Frase corta con la medida del imán redondo que hay que comprar. */
export const textoImanDisco = (diametro: number, grosor: number) =>
  `Necesitas un imán redondo de neodimio de ${mm(diametro, diametro % 1 ? 1 : 0)} de ancho y ${mm(grosor, grosor % 1 ? 1 : 0)} de grueso.`;
