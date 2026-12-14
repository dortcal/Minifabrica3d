// PequeFábrica 3D. © David 2026. Diseñado por David OZC.
// Licencia CC BY-NC-ND 4.0 (Reconocimiento - NoComercial - SinObraDerivada). Uso gratuito en centros educativos.
/** «Mis diseños»: lo guardado en este navegador, para seguir otro día, y la opción de abrir una copia. */
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import type { Diseno } from '../../almacen/disenos';
import { misDisenos } from '../../almacen/navegador';
import { ErrorProyecto } from '../../exportar/proyecto';
import { enlaceDiseno } from '../ruta';

const FECHA = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long' });
const HORA = new Intl.DateTimeFormat('es-ES', { hour: '2-digit', minute: '2-digit' });

function cuando(iso: string, ahora = new Date()): string {
  const f = new Date(iso);
  if (Number.isNaN(f.getTime())) return '';
  const dias = Math.round((new Date(ahora.toDateString()).getTime() - new Date(f.toDateString()).getTime()) / 86_400_000);
  if (dias === 0) return `Hoy, ${HORA.format(f)}`;
  if (dias === 1) return `Ayer, ${HORA.format(f)}`;
  return FECHA.format(f);
}

/** Carga la lista de «Mis diseños» (null mientras se lee). */
export function useMisDisenos() {
  const [lista, setLista] = useState<Diseno[] | null>(null);
  useEffect(() => {
    let vivo = true;
    misDisenos().listar().then((l) => { if (vivo) setLista(l); }, () => { if (vivo) setLista([]); });
    return () => { vivo = false; };
  }, []);
  return [lista, setLista] as const;
}

/** Botón para abrir una copia descargada (.pf3d.json): la añade a «Mis diseños» y la abre. */
export function AbrirArchivo() {
  const [aviso, setAviso] = useState<string | null>(null);
  const entrada = useRef<HTMLInputElement>(null);

  const abrir = async (archivo: File | undefined) => {
    if (!archivo) return;
    setAviso(null);
    try {
      if (archivo.size > 2_000_000) throw new Error('grande');
      const d = await misDisenos().importar(await archivo.text());
      window.location.hash = enlaceDiseno(d.id);
    } catch (e) {
      setAviso(e instanceof ErrorProyecto && !e.message.startsWith('El archivo no es')
        ? e.message
        : 'Ese archivo no es un diseño de PequeFábrica 3D. Busca uno que termine en .pf3d.json');
    } finally {
      if (entrada.current) entrada.current.value = '';
    }
  };

  return (
    <>
      <label className="boton boton--suave mis-disenos__abrir">
        <input
          ref={entrada}
          type="file"
          accept=".json,application/json"
          className="visualmente-oculto"
          data-testid="abrir-archivo"
          onChange={(e) => void abrir(e.target.files?.[0])}
        />
        Abrir un archivo guardado
      </label>
      {aviso && <p className="mis-disenos__aviso" role="alert">{aviso}</p>}
    </>
  );
}

/** Franja discreta para quien todavía no tiene nada guardado en este navegador. */
export function SinDisenos() {
  return (
    <section className="mis-disenos mis-disenos--vacio" aria-label="Abrir un diseño guardado">
      <p>¿Tienes una copia de un diseño en un archivo? Ábrela aquí y sigue donde lo dejaste.</p>
      <AbrirArchivo />
    </section>
  );
}

export function MisDisenos({ lista, alBorrar }: { lista: Diseno[]; alBorrar: (id: string) => void }) {
  const [borrando, setBorrando] = useState<string | null>(null);
  const borrar = async (id: string) => {
    await misDisenos().borrar(id);
    setBorrando(null);
    alBorrar(id);
  };

  return (
    <section className="mis-disenos" aria-labelledby="titulo-mis-disenos" data-testid="mis-disenos">
      <div className="mis-disenos__cabecera">
        <h2 id="titulo-mis-disenos">Mis diseños</h2>
        <p>Se guardan solos en este navegador. Toca uno para seguir.</p>
      </div>
      <ul className="mis-disenos__lista">
        {lista.map((d) => (
          <li key={d.id} className="diseno" style={{ '--pieza': d.color ?? '#ff7a1a' } as CSSProperties}>
            <a className="diseno__enlace" href={enlaceDiseno(d.id)}>
              <span className="diseno__foto">
                {d.miniatura ? <img src={d.miniatura} alt="" width={240} height={180} /> : <span className="diseno__sin-foto" aria-hidden="true" />}
              </span>
              <span className="diseno__nombre">{d.nombre}</span>
              <span className="diseno__fecha">{cuando(d.modificado)}</span>
            </a>
            {borrando === d.id ? (
              <div className="diseno__confirmar" role="group" aria-label={`¿Borrar ${d.nombre}?`}>
                <span>¿Lo borramos?</span>
                <button type="button" className="diseno__si" onClick={() => void borrar(d.id)}>Sí, borrar</button>
                <button type="button" className="diseno__no" onClick={() => setBorrando(null)}>No</button>
              </div>
            ) : (
              <button type="button" className="diseno__borrar" aria-label={`Borrar ${d.nombre}`} onClick={() => setBorrando(d.id)}>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </button>
            )}
          </li>
        ))}
      </ul>
      <AbrirArchivo />
    </section>
  );
}
