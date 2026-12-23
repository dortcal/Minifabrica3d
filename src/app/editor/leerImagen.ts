// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * Lee una imagen del alumno en el propio navegador y la reduce a la rejilla de «tinta» que usa el
 * motor (motor/imagen.ts). Nada sale del equipo: el archivo se abre con un <img> local y se pinta
 * en un lienzo que nunca se envía a ningún sitio.
 *
 * - Con fondo transparente (PNG, WebP, SVG…), el dibujo es lo que no es transparente.
 * - Sin transparencia (JPG…), el dibujo es lo oscuro y el fondo lo claro.
 * Se recortan los bordes vacíos para que el dibujo ocupe todo su cuadro.
 */
import { LADO_MAXIMO_IMAGEN, nivelRecomendado, type RejillaImagen } from '../../motor/imagen';

export const TIPOS_ACEPTADOS = 'image/png,image/jpeg,image/webp,image/gif,image/svg+xml,image/bmp,image/avif,.png,.jpg,.jpeg,.webp,.gif,.svg,.bmp,.avif';
const EXTENSIONES = /\.(png|jpe?g|webp|gif|svg|bmp|avif)$/i;
const PESO_MAXIMO = 15 * 1024 * 1024;
/** Resolución intermedia para medir y recortar antes de reducir a la rejilla final. */
const LADO_LECTURA = 480;

export class ErrorImagen extends Error {}

export interface ImagenLeida { rejilla: RejillaImagen; nivel: number }

function cargar(url: string): Promise<HTMLImageElement> {
  return new Promise((ok, ko) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = () => ko(new ErrorImagen('No podemos abrir esta imagen. Guárdala como SVG o PNG y vuelve a probar.'));
    img.src = url;
  });
}

/** Proporción ancho/alto de un SVG según su viewBox (algunos navegadores no dan su tamaño). */
async function proporcionSvg(archivo: File): Promise<number | null> {
  const texto = await archivo.slice(0, 4000).text();
  const vb = /viewBox\s*=\s*["']\s*[-\d.eE]+[\s,]+[-\d.eE]+[\s,]+([\d.eE]+)[\s,]+([\d.eE]+)/.exec(texto);
  if (!vb) return null;
  const w = Number(vb[1]), h = Number(vb[2]);
  return w > 0 && h > 0 ? w / h : null;
}

/** Dibuja el archivo en un lienzo de `lado` píxeles de lado mayor y devuelve sus píxeles RGBA. */
export async function pixelesDeArchivo(archivo: File, lado: number): Promise<{ data: Uint8ClampedArray; ancho: number; alto: number }> {
  if (!archivo.type.startsWith('image/') && !EXTENSIONES.test(archivo.name)) {
    throw new ErrorImagen('Este archivo no es una imagen. Elige un SVG (el mejor), PNG o JPG.');
  }
  if (archivo.size > PESO_MAXIMO) throw new ErrorImagen('Esta imagen pesa demasiado. Prueba con una más pequeña.');
  const esSvg = archivo.type === 'image/svg+xml' || /\.svg$/i.test(archivo.name);
  const url = URL.createObjectURL(archivo);
  let img: HTMLImageElement;
  try {
    img = await cargar(url);
  } finally {
    URL.revokeObjectURL(url);
  }
  let proporcion = img.naturalWidth > 0 && img.naturalHeight > 0 ? img.naturalWidth / img.naturalHeight : 1;
  if (esSvg) proporcion = (await proporcionSvg(archivo)) ?? proporcion;
  const ancho = Math.max(1, Math.round(proporcion >= 1 ? lado : lado * proporcion));
  const alto = Math.max(1, Math.round(proporcion >= 1 ? lado / proporcion : lado));

  const lienzo = document.createElement('canvas');
  lienzo.width = ancho;
  lienzo.height = alto;
  const ctx = lienzo.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new ErrorImagen('Este navegador no puede leer imágenes.');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, ancho, alto);
  const { data } = ctx.getImageData(0, 0, ancho, alto);
  return { data, ancho, alto };
}

/** Convierte un archivo de imagen en rejilla de tinta y propone un nivel de «Cuánto dibujo». */
export async function leerImagen(archivo: File): Promise<ImagenLeida> {
  const { data, ancho, alto } = await pixelesDeArchivo(archivo, LADO_LECTURA);
  return rejillaDePixeles(data, ancho, alto);
}

/**
 * Parte pura (se prueba sin navegador): píxeles RGBA → tinta → recorte → rejilla reducida.
 */
export function rejillaDePixeles(rgba: Uint8ClampedArray | Uint8Array, ancho: number, alto: number): ImagenLeida {
  const n = ancho * alto;
  let transparentes = 0;
  for (let i = 0; i < n; i++) if (rgba[i * 4 + 3] < 200) transparentes++;
  const porTransparencia = transparentes > n * 0.01;
  const tinta = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const [r, g, b, a] = [rgba[i * 4], rgba[i * 4 + 1], rgba[i * 4 + 2], rgba[i * 4 + 3]];
    // Luminancia (Rec. 709) del color sobre fondo blanco.
    const luz = (0.2126 * r + 0.7152 * g + 0.0722 * b) * (a / 255) + 255 * (1 - a / 255);
    tinta[i] = porTransparencia ? a : Math.round(255 - luz);
  }

  // Recorte a la caja del dibujo (con el umbral recomendado) más un píxel de margen.
  const nivel = nivelRecomendado(tinta);
  const umbral = 255 * (1 - nivel / 100);
  let x0 = ancho, y0 = alto, x1 = -1, y1 = -1;
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      if (tinta[y * ancho + x] >= umbral) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) throw new ErrorImagen('Tu imagen está en blanco: no hay ningún dibujo que fabricar.');
  x0 = Math.max(0, x0 - 1); y0 = Math.max(0, y0 - 1);
  x1 = Math.min(ancho - 1, x1 + 1); y1 = Math.min(alto - 1, y1 + 1);
  const cw = x1 - x0 + 1, ch = y1 - y0 + 1;

  // Reducción por promedio de áreas (cada píxel final es la media de los que cubre).
  const escala = Math.min(1, LADO_MAXIMO_IMAGEN / Math.max(cw, ch));
  const fw = Math.max(2, Math.round(cw * escala)), fh = Math.max(2, Math.round(ch * escala));
  const salida = new Uint8Array(fw * fh);
  for (let fy = 0; fy < fh; fy++) {
    const ya = y0 + (fy * ch) / fh, yb = y0 + ((fy + 1) * ch) / fh;
    for (let fx = 0; fx < fw; fx++) {
      const xa = x0 + (fx * cw) / fw, xb = x0 + ((fx + 1) * cw) / fw;
      let suma = 0, peso = 0;
      for (let y = Math.floor(ya); y < Math.ceil(yb); y++) {
        const wy = Math.min(yb, y + 1) - Math.max(ya, y);
        for (let x = Math.floor(xa); x < Math.ceil(xb); x++) {
          const w = wy * (Math.min(xb, x + 1) - Math.max(xa, x));
          suma += w * tinta[Math.min(alto - 1, y) * ancho + Math.min(ancho - 1, x)];
          peso += w;
        }
      }
      salida[fy * fw + fx] = Math.round(peso > 0 ? suma / peso : 0);
    }
  }
  return { rejilla: { ancho: fw, alto: fh, tinta: salida }, nivel: nivelRecomendado(salida) };
}
