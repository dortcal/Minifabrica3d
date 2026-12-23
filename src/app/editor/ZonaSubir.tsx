// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** Zona para subir una imagen: elegir archivo, arrastrar o pegar. La lee quien la usa, en este ordenador. */
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { ErrorImagen, TIPOS_ACEPTADOS } from './leerImagen';

interface Props {
  /** ¿Ya hay una imagen? Cambia el texto y el peso del botón. */
  hay: boolean;
  textos: { elegir: string; cambiar: string; leyendo: string; ayuda: string };
  idPrueba: string;
  /** Lee el archivo; si lanza un ErrorImagen, su mensaje se enseña al alumno. */
  onArchivo: (archivo: File) => Promise<void>;
  /** Vista previa, encima del botón. */
  children?: ReactNode;
}

export function ZonaSubir({ hay, textos, idPrueba, onArchivo, children }: Props) {
  const id = useId();
  const entrada = useRef<HTMLInputElement>(null);
  const [leyendo, setLeyendo] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [encima, setEncima] = useState(false);

  const abrir = async (archivo: File | undefined | null) => {
    if (!archivo) return;
    setError(null);
    setLeyendo(true);
    try {
      await onArchivo(archivo);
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

  return (
    <>
      <div
        className={`imagen-propia__zona${encima ? ' imagen-propia__zona--encima' : ''}`}
        onDragOver={(e) => { e.preventDefault(); setEncima(true); }}
        onDragLeave={() => setEncima(false)}
        onDrop={(e) => { e.preventDefault(); setEncima(false); void abrir(e.dataTransfer.files[0]); }}
      >
        {children}
        <input ref={entrada} id={id} className="imagen-propia__archivo" type="file" accept={TIPOS_ACEPTADOS}
          onChange={(e) => void abrir(e.target.files?.[0])} data-testid={idPrueba} />
        <label htmlFor={id} className={`boton ${hay ? 'boton--suave' : 'boton--principal'}`} aria-disabled={leyendo || undefined}>
          {leyendo ? textos.leyendo : hay ? textos.cambiar : textos.elegir}
        </label>
        {!hay && <p className="control__ayuda">{textos.ayuda}</p>}
        <p className="imagen-propia__consejo" data-testid="consejo-svg"><b>Consejo:</b> elige una imagen <b>SVG</b>. Es la que mejor sale.</p>
      </div>
      {error && <p className="aviso aviso--aviso" role="alert">{error}</p>}
    </>
  );
}
