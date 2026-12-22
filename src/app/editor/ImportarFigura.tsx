// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** «Tu dibujo» en «Del dibujo al 3D»: subir uno propio o empezar con un ejemplo. */
import { useEffect, useId, useMemo, useRef } from 'react';
import { deHex, decodificarFigura } from '../../motor/figura';
import { NOMBRES_EJEMPLOS } from '../../plantillas/dibujo';
import { EJEMPLOS, type EjemploId } from '../../plantillas/dibujo/ejemplos';
import { leerFigura, type FiguraParaGuardar } from './leerFigura';
import { ZonaSubir } from './ZonaSubir';

/** El dibujo tal como lo entiende la aplicación: silueta y colores separados. */
function PintarFigura({ codigo, rellenar, etiqueta }: { codigo: string; rellenar: boolean; etiqueta?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const figura = useMemo(() => decodificarFigura(codigo), [codigo]);
  useEffect(() => {
    const lienzo = ref.current, ctx = lienzo?.getContext('2d');
    if (!lienzo || !ctx || !figura) return;
    lienzo.width = figura.ancho;
    lienzo.height = figura.alto;
    const img = ctx.createImageData(figura.ancho, figura.alto);
    const colores = figura.colores.map(deHex);
    const silueta = rellenar ? figura.llena : figura.calada;
    figura.zona.forEach((z, i) => img.data.set([...colores[z], silueta[i]], i * 4));
    ctx.putImageData(img, 0, 0);
  }, [figura, rellenar]);
  if (!figura) return null;
  return <canvas ref={ref} className="figura-pintada" role={etiqueta ? 'img' : undefined} aria-label={etiqueta} aria-hidden={etiqueta ? undefined : true} />;
}

interface Props {
  codigo: string;
  rellenar: boolean;
  onFigura: (f: FiguraParaGuardar) => void;
}

export function ImportarFigura({ codigo, rellenar, onFigura }: Props) {
  const id = useId();
  const ids = Object.keys(EJEMPLOS) as EjemploId[];
  const ejemplo = ids.find((e) => EJEMPLOS[e].codigo === codigo);
  const propio = !ejemplo && codigo !== '';
  const colores = propio ? decodificarFigura(codigo)?.colores.length ?? 0 : 0;

  return (
    <div className="control imagen-propia">
      <p className="control__etiqueta">Sube tu dibujo</p>
      <ZonaSubir hay={propio} idPrueba="subir-dibujo"
        textos={{ elegir: 'Elegir mi dibujo', cambiar: 'Cambiar el dibujo', leyendo: 'Leyendo el dibujo…', ayuda: 'O arrástralo aquí. También puedes copiarlo y pegarlo con Ctrl + V.' }}
        onArchivo={async (archivo) => onFigura(await leerFigura(archivo))}>
        {propio && (
          <figure className="imagen-propia__previa" data-testid="previa-dibujo">
            <PintarFigura codigo={codigo} rellenar={rellenar} etiqueta="Así hemos leído tu dibujo" />
            <figcaption>{colores === 1 ? 'Hemos encontrado un color.' : `Hemos encontrado ${colores} colores.`}</figcaption>
          </figure>
        )}
      </ZonaSubir>

      <fieldset className="control ejemplos-dibujo">
        <legend className="control__etiqueta">O prueba con uno de estos</legend>
        <div className="opciones opciones--dibujo">
          {ids.map((e) => (
            <label key={e} className="opcion">
              <input type="radio" name={id} checked={e === ejemplo} onChange={() => onFigura(EJEMPLOS[e])} />
              <span className="opcion__caja">
                <PintarFigura codigo={EJEMPLOS[e].codigo} rellenar={EJEMPLOS[e].rellenar} />
                <span className="opcion__nombre">{NOMBRES_EJEMPLOS[e]}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <details className="imagen-propia__ayuda">
        <summary>¿Qué dibujo sale mejor?</summary>
        <ul>
          <li><b>Un SVG con colores lisos.</b> Puedes hacerlo tú en Inkscape, en Scratch (guardando el disfraz) o en cualquier programa de dibujo vectorial.</li>
          <li><b>Sin fondo.</b> Si no hay SVG, usa un PNG con fondo transparente o un dibujo sobre papel blanco.</li>
          <li>Figuras enteras, de cuerpo gordito y con los trazos gruesos. Los brazos o antenas muy finos se rompen.</li>
          <li>Hasta 6 colores. Los que se parecen mucho se juntan.</li>
          <li>Un dibujo plano no cuenta cómo es por detrás. Por eso la parte de atrás sale lisa.</li>
          <li>Usa dibujos tuyos o que se puedan compartir (por ejemplo, con licencia libre).</li>
          <li>Tu dibujo no se envía a ningún sitio: se queda en este ordenador.</li>
        </ul>
      </details>
    </div>
  );
}
