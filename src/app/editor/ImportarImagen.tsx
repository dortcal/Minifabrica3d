// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/**
 * «Mi imagen»: subir (o arrastrar, o pegar) una imagen propia y ajustar qué parte se fabrica.
 * Todo pasa en este ordenador: la imagen se lee aquí y solo se guarda su versión reducida.
 */
import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { codificarImagen, decodificarImagen, fraccionDibujo, umbralDeNivel } from '../../motor/imagen';
import type { Rango } from '../../plantillas/tipos';
import { ErrorImagen, leerImagen, TIPOS_ACEPTADOS } from './leerImagen';

interface Props {
  codigo: string;
  nivel: number;
  invertir: boolean;
  rangoNivel?: Rango;
  /** Imagen nueva: su texto y el nivel recomendado. */
  onImagen: (codigo: string, nivel: number) => void;
  onNivel: (nivel: number) => void;
  onInvertir: (invertir: boolean) => void;
}

/** Vista previa de lo que se fabrica: en oscuro, el dibujo; en claro, lo que no sale. */
function Previa({ codigo, nivel, invertir }: { codigo: string; nivel: number; invertir: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const rejilla = useMemo(() => decodificarImagen(codigo), [codigo]);
  useEffect(() => {
    const lienzo = ref.current;
    const ctx = lienzo?.getContext('2d');
    if (!lienzo || !ctx || !rejilla) return;
    lienzo.width = rejilla.ancho;
    lienzo.height = rejilla.alto;
    const img = ctx.createImageData(rejilla.ancho, rejilla.alto);
    const u = umbralDeNivel(nivel);
    rejilla.tinta.forEach((t, i) => {
      const dibujo = (invertir ? 255 - t : t) >= u;
      img.data.set(dibujo ? [27, 35, 80, 255] : [255, 255, 255, 255], i * 4);
    });
    ctx.putImageData(img, 0, 0);
  }, [rejilla, nivel, invertir]);
  if (!rejilla) return null;
  const pct = Math.round(fraccionDibujo(rejilla, nivel, invertir) * 100);
  return (
    <figure className="imagen-propia__previa">
      <canvas ref={ref} role="img" aria-label={`Así queda tu imagen: el ${pct} % es dibujo`} data-testid="previa-imagen" />
      <figcaption>Lo oscuro es lo que se fabrica.</figcaption>
    </figure>
  );
}

export function ImportarImagen({ codigo, nivel, invertir, rangoNivel, onImagen, onNivel, onInvertir }: Props) {
  const id = useId();
  const entrada = useRef<HTMLInputElement>(null);
  const [leyendo, setLeyendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [encima, setEncima] = useState(false);
  const hay = codigo !== '' && decodificarImagen(codigo) !== null;

  const abrir = async (archivo: File | undefined | null) => {
    if (!archivo) return;
    setError(null);
    setLeyendo(true);
    try {
      const { rejilla, nivel: recomendado } = await leerImagen(archivo);
      onImagen(codificarImagen(rejilla), recomendado);
    } catch (e) {
      setError(e instanceof ErrorImagen ? e.message : 'No hemos podido leer esta imagen. Prueba con otra.');
    } finally {
      setLeyendo(false);
      if (entrada.current) entrada.current.value = '';
    }
  };

  // Pegar una imagen copiada (Ctrl+V) mientras se ve este paso.
  const abrirRef = useRef(abrir);
  abrirRef.current = abrir;
  useEffect(() => {
    const alPegar = (e: ClipboardEvent) => {
      const archivo = [...(e.clipboardData?.files ?? [])].find((f) => f.type.startsWith('image/'));
      if (!archivo) return;
      e.preventDefault();
      void abrirRef.current(archivo);
    };
    document.addEventListener('paste', alPegar);
    return () => document.removeEventListener('paste', alPegar);
  }, []);

  const min = rangoNivel?.min ?? 5, max = rangoNivel?.max ?? 95;

  return (
    <div className="control imagen-propia">
      <p className="control__etiqueta">Tu imagen</p>
      <div
        className={`imagen-propia__zona${encima ? ' imagen-propia__zona--encima' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setEncima(true); }}
        onDragLeave={() => setEncima(false)}
        onDrop={(e) => { e.preventDefault(); setEncima(false); void abrir(e.dataTransfer.files[0]); }}
      >
        {hay && <Previa codigo={codigo} nivel={nivel} invertir={invertir} />}
        <input ref={entrada} id={id} className="imagen-propia__archivo" type="file" accept={TIPOS_ACEPTADOS}
          onChange={(e) => void abrir(e.target.files?.[0])} data-testid="subir-imagen" />
        <label htmlFor={id} className={`boton ${hay ? 'boton--suave' : 'boton--principal'}`} aria-disabled={leyendo || undefined}>
          {leyendo ? 'Leyendo la imagen…' : hay ? 'Cambiar la imagen' : 'Elegir una imagen'}
        </label>
        {!hay && <p className="control__ayuda">O arrástrala aquí. También puedes copiar una imagen y pegarla con Ctrl + V.</p>}
        <p className="imagen-propia__consejo" data-testid="consejo-svg"><b>Consejo:</b> elige una imagen <b>SVG</b>. Es la que mejor sale.</p>
      </div>
      {error && <p className="aviso aviso--aviso" role="alert">{error}</p>}

      {hay && (
        <>
          <div className="control imagen-propia__ajuste">
            <label className="control__etiqueta" htmlFor={`${id}-nivel`}>Cuánto dibujo</label>
            <div className="deslizador">
              <button type="button" className="boton-redondo" aria-label="Menos dibujo" disabled={nivel <= min} onClick={() => onNivel(Math.max(min, nivel - 5))}>−</button>
              <input id={`${id}-nivel`} type="range" min={min} max={max} step={1} value={nivel} aria-valuetext={`${nivel} de ${max}`}
                onChange={(e) => onNivel(Number(e.target.value))} />
              <button type="button" className="boton-redondo" aria-label="Más dibujo" disabled={nivel >= max} onClick={() => onNivel(Math.min(max, nivel + 5))}>+</button>
            </div>
            <p className="imagen-propia__extremos" aria-hidden="true"><span>Poco</span><span>Mucho</span></p>
          </div>
          <label className="control interruptor">
            <input type="checkbox" role="switch" checked={invertir} onChange={(e) => onInvertir(e.target.checked)} />
            <span className="interruptor__pista" aria-hidden="true" />
            <span className="control__etiqueta">Al revés (el fondo pasa a ser el dibujo)</span>
          </label>
        </>
      )}

      <details className="imagen-propia__ayuda">
        <summary>¿Qué imagen sale mejor?</summary>
        <ul>
          <li><b>La mejor: SVG.</b> Es un dibujo hecho con líneas, no con puntitos, así que sus bordes salen limpios. Al buscar, escribe «svg» (por ejemplo, «gato svg»).</li>
          <li>Si no hay SVG, usa un <b>PNG con fondo transparente</b> o un dibujo oscuro sobre fondo blanco.</li>
          <li>También sirven JPG, WebP y GIF, pero sus bordes salen peor.</li>
          <li>Busca siluetas e iconos sencillos, con trazos gruesos. Las fotos salen como manchas.</li>
          <li>Usa dibujos tuyos o imágenes que se puedan compartir (por ejemplo, con licencia libre).</li>
          <li>Tu imagen no se envía a ningún sitio: se queda en este ordenador.</li>
        </ul>
      </details>
    </div>
  );
}
